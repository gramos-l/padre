/**
 * Cifrado de extremo a extremo de los campos sensibles.
 *
 * El objetivo es que ni el servidor ni quien administre el proyecto de
 * Supabase pueda leer importes, conceptos ni parámetros financieros: todo se
 * cifra y descifra en el navegador con una clave que nunca se envía.
 *
 * Modelo de claves (dos niveles, a propósito):
 *
 *   contraseña ──PBKDF2──> KEK ──envuelve──> DEK ──AES-GCM──> datos
 *
 * Los datos se cifran con una clave aleatoria (DEK), y la DEK se guarda
 * *envuelta* por otra derivada de la contraseña (KEK). Cifrar directamente con
 * la contraseña obligaría a re-cifrar toda la base de datos en cada cambio de
 * contraseña; así solo hay que volver a envolver la DEK.
 *
 * Se usa solo Web Crypto, disponible en el navegador y en Node, para no añadir
 * dependencias. La derivación es PBKDF2-SHA256: Argon2id resistiría mejor a
 * ataques con GPU, pero no existe de forma nativa y exigiría una librería
 * WebAssembly.
 */

const ITERACIONES_PBKDF2 = 600_000; // recomendación de OWASP para PBKDF2-SHA256
const BYTES_IV = 12; // tamaño estándar del nonce de AES-GCM
const BYTES_SAL = 16;
const VERSION = "v1";

const codificador = new TextEncoder();
const decodificador = new TextDecoder();

function base64(bytes: Uint8Array): string {
  let binario = "";
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario);
}

function desdeBase64(texto: string): Uint8Array {
  const binario = atob(texto);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

function aleatorios(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n));
}

/** Sal nueva para derivar una clave. Se guarda en claro junto al usuario. */
export function generarSal(): string {
  return base64(aleatorios(BYTES_SAL));
}

/**
 * Deriva la clave que envuelve a la DEK (KEK) a partir de un secreto que el
 * usuario conoce: su contraseña o su código de recuperación.
 *
 * `extractable: false` es deliberado: la clave resultante no se puede exportar
 * desde JavaScript, así que ni siquiera un XSS podría robarla y usarla fuera
 * de la página.
 */
export async function derivarKEK(secreto: string, salBase64: string): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey("raw", codificador.encode(secreto), "PBKDF2", false, [
    "deriveKey",
  ]);

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: desdeBase64(salBase64) as BufferSource,
      iterations: ITERACIONES_PBKDF2,
      hash: "SHA-256",
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["wrapKey", "unwrapKey"],
  );
}

/** Clave aleatoria con la que se cifran los datos. Nunca sale sin envolver. */
export async function crearDEK(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
}

/** Envuelve la DEK con la KEK para poder guardarla en la base de datos. */
export async function envolverDEK(dek: CryptoKey, kek: CryptoKey): Promise<string> {
  const iv = aleatorios(BYTES_IV);
  const envuelta = await crypto.subtle.wrapKey("raw", dek, kek, {
    name: "AES-GCM",
    iv: iv as BufferSource,
  });
  return `${VERSION}.${base64(iv)}.${base64(new Uint8Array(envuelta))}`;
}

/**
 * Recupera la DEK a partir de su versión envuelta. Lanza si el secreto es
 * incorrecto: AES-GCM detecta la manipulación, no devuelve datos corruptos.
 *
 * `extraible` por defecto es `false`, que es lo que se quiere en el uso
 * normal: la clave sirve para cifrar y descifrar, pero no se puede exportar,
 * así que un XSS no podría robarla. El problema es que una clave no extraíble
 * tampoco se puede volver a envolver, y sin eso sería imposible cambiar de
 * contraseña. Por eso el cambio de contraseña —y solo él— la pide extraíble,
 * durante el tiempo justo de re-envolverla.
 */
export async function desenvolverDEK(
  envueltaSerializada: string,
  kek: CryptoKey,
  extraible = false,
): Promise<CryptoKey> {
  const [version, ivB64, datosB64] = envueltaSerializada.split(".");
  if (version !== VERSION) throw new Error(`Versión de clave no soportada: ${version}`);

  return crypto.subtle.unwrapKey(
    "raw",
    desdeBase64(datosB64) as BufferSource,
    kek,
    { name: "AES-GCM", iv: desdeBase64(ivB64) as BufferSource },
    { name: "AES-GCM", length: 256 },
    extraible,
    ["encrypt", "decrypt"],
  );
}

/**
 * Cifra un valor. Cada llamada usa un IV nuevo, requisito de AES-GCM:
 * reutilizar IV con la misma clave rompería el cifrado por completo.
 */
export async function cifrar(dek: CryptoKey, valor: string): Promise<string> {
  const iv = aleatorios(BYTES_IV);
  const cifrado = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    dek,
    codificador.encode(valor),
  );
  return `${VERSION}.${base64(iv)}.${base64(new Uint8Array(cifrado))}`;
}

export async function descifrar(dek: CryptoKey, serializado: string): Promise<string> {
  const [version, ivB64, datosB64] = serializado.split(".");
  if (version !== VERSION) throw new Error(`Versión de cifrado no soportada: ${version}`);

  const plano = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: desdeBase64(ivB64) as BufferSource },
    dek,
    desdeBase64(datosB64) as BufferSource,
  );
  return decodificador.decode(plano);
}

/** ¿El valor ya está cifrado? Sirve durante la migración, con datos mezclados. */
export function estaCifrado(valor: string | null | undefined): boolean {
  return typeof valor === "string" && valor.startsWith(`${VERSION}.`);
}

/**
 * Cifra un importe conservando los céntimos exactos. Se guarda como texto
 * para no perder precisión al pasar por coma flotante.
 */
export async function cifrarImporte(dek: CryptoKey, importe: number): Promise<string> {
  return cifrar(dek, importe.toFixed(2));
}

export async function descifrarImporte(dek: CryptoKey, serializado: string): Promise<number> {
  return Number(await descifrar(dek, serializado));
}

const ALFABETO_RECUPERACION = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin I, O, 0, 1

/**
 * Código que permite recuperar los datos si se olvida la contraseña. Sin él no
 * hay vuelta atrás: el servidor no puede descifrar nada.
 * Formato: 8 grupos de 4 caracteres, sin los que se confunden al copiarlos.
 */
export function generarCodigoRecuperacion(): string {
  const bytes = aleatorios(32);
  let codigo = "";
  for (let i = 0; i < 32; i++) {
    if (i > 0 && i % 4 === 0) codigo += "-";
    codigo += ALFABETO_RECUPERACION[bytes[i] % ALFABETO_RECUPERACION.length];
  }
  return codigo;
}
