import { describe, expect, it } from "vitest";
import {
  cifrar,
  cifrarImporte,
  crearDEK,
  derivarKEK,
  descifrar,
  descifrarImporte,
  desenvolverDEK,
  envolverDEK,
  estaCifrado,
  generarCodigoRecuperacion,
  generarSal,
} from "./e2e";

// PBKDF2 con 600.000 iteraciones tarda ~1s, y varios tests derivan claves.
const TIEMPO = 30_000;

describe("cifrado de campos", () => {
  it("descifra lo que cifra", async () => {
    const dek = await crearDEK();
    const original = "Compra en el supermercado";
    expect(await descifrar(dek, await cifrar(dek, original))).toBe(original);
  });

  it("produce resultados distintos para el mismo valor", async () => {
    // Si el IV se reutilizara, dos valores iguales darían el mismo cifrado y
    // se podría deducir cuáles se repiten sin descifrar nada.
    const dek = await crearDEK();
    expect(await cifrar(dek, "40,00")).not.toBe(await cifrar(dek, "40,00"));
  });

  it("falla al descifrar con otra clave en vez de devolver basura", async () => {
    const dek = await crearDEK();
    const otra = await crearDEK();
    const cifrado = await cifrar(dek, "secreto");
    await expect(descifrar(otra, cifrado)).rejects.toThrow();
  });

  it("detecta un valor manipulado", async () => {
    const dek = await crearDEK();
    const cifrado = await cifrar(dek, "100.00");
    const [v, iv, datos] = cifrado.split(".");
    // Se altera un carácter del texto cifrado.
    const alterado = `${v}.${iv}.${datos[0] === "A" ? "B" : "A"}${datos.slice(1)}`;
    await expect(descifrar(dek, alterado)).rejects.toThrow();
  });

  it("conserva los céntimos exactos de un importe", async () => {
    const dek = await crearDEK();
    for (const importe of [0.01, 23.4, 1234.56, -45.9, 0]) {
      expect(await descifrarImporte(dek, await cifrarImporte(dek, importe))).toBeCloseTo(importe, 2);
    }
  });

  it("reconoce si un valor está cifrado", async () => {
    const dek = await crearDEK();
    expect(estaCifrado(await cifrar(dek, "x"))).toBe(true);
    expect(estaCifrado("23.40")).toBe(false);
    expect(estaCifrado(null)).toBe(false);
  });
});

describe("gestión de claves", () => {
  it(
    "recupera la misma clave de datos con la contraseña correcta",
    async () => {
      const sal = generarSal();
      const kek = await derivarKEK("contraseña-de-prueba", sal);
      const dek = await crearDEK();
      const envuelta = await envolverDEK(dek, kek);

      // Simula un inicio de sesión posterior: se deriva de nuevo desde cero.
      const kekDeNuevo = await derivarKEK("contraseña-de-prueba", sal);
      const dekRecuperada = await desenvolverDEK(envuelta, kekDeNuevo);

      const cifrado = await cifrar(dek, "mismo dato");
      expect(await descifrar(dekRecuperada, cifrado)).toBe("mismo dato");
    },
    TIEMPO,
  );

  it(
    "no desenvuelve la clave con una contraseña incorrecta",
    async () => {
      const sal = generarSal();
      const kek = await derivarKEK("correcta", sal);
      const envuelta = await envolverDEK(await crearDEK(), kek);

      const kekMala = await derivarKEK("incorrecta", sal);
      await expect(desenvolverDEK(envuelta, kekMala)).rejects.toThrow();
    },
    TIEMPO,
  );

  it(
    "permite cambiar de contraseña sin re-cifrar los datos",
    async () => {
      const sal = generarSal();
      const dek = await crearDEK();
      const cifrado = await cifrar(dek, "dato que no se toca");

      const envueltaVieja = await envolverDEK(dek, await derivarKEK("vieja", sal));

      // Cambio de contraseña: se desenvuelve pidiéndola extraíble, que es lo
      // único que permite volver a envolverla con la nueva contraseña.
      const salNueva = generarSal();
      const dekRecuperada = await desenvolverDEK(envueltaVieja, await derivarKEK("vieja", sal), true);
      const envueltaNueva = await envolverDEK(dekRecuperada, await derivarKEK("nueva", salNueva));

      const dekFinal = await desenvolverDEK(envueltaNueva, await derivarKEK("nueva", salNueva));
      // El dato sigue siendo legible sin haberlo vuelto a cifrar.
      expect(await descifrar(dekFinal, cifrado)).toBe("dato que no se toca");
    },
    TIEMPO,
  );

  it(
    "el código de recuperación abre los datos igual que la contraseña",
    async () => {
      const dek = await crearDEK();
      const cifrado = await cifrar(dek, "importe secreto");

      const salPass = generarSal();
      const salCodigo = generarSal();
      const codigo = generarCodigoRecuperacion();

      // La misma DEK se envuelve dos veces, una por cada secreto.
      await envolverDEK(dek, await derivarKEK("la-contraseña", salPass));
      const porCodigo = await envolverDEK(dek, await derivarKEK(codigo, salCodigo));

      const dekRecuperada = await desenvolverDEK(porCodigo, await derivarKEK(codigo, salCodigo));
      expect(await descifrar(dekRecuperada, cifrado)).toBe("importe secreto");
    },
    TIEMPO,
  );

  it("genera códigos de recuperación distintos y con formato legible", () => {
    const a = generarCodigoRecuperacion();
    expect(a).toMatch(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){7}$/);
    expect(a).not.toBe(generarCodigoRecuperacion());
    // Sin caracteres que se confundan al transcribirlo a mano.
    expect(a).not.toMatch(/[IO01]/);
  });

  it("usa una sal distinta cada vez", () => {
    expect(generarSal()).not.toBe(generarSal());
  });

  it(
    "en el uso normal la clave no se puede exportar",
    async () => {
      // Esta es la protección frente a XSS: aunque se cuele código en la
      // página, puede usar la clave mientras dure la sesión, pero no sacarla.
      const sal = generarSal();
      const kek = await derivarKEK("contraseña", sal);
      const envuelta = await envolverDEK(await crearDEK(), kek);

      const dek = await desenvolverDEK(envuelta, await derivarKEK("contraseña", sal));
      expect(dek.extractable).toBe(false);
      await expect(crypto.subtle.exportKey("raw", dek)).rejects.toThrow();
    },
    TIEMPO,
  );
});
