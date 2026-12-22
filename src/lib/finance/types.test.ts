import { describe, expect, it } from "vitest";
import { agruparPorPadre, type Categoria } from "./types";

function cat(parcial: Partial<Categoria> & Pick<Categoria, "id" | "nombre">): Categoria {
  return {
    grupo: "fijo",
    importe_base: 0,
    periodicidad: "mes",
    edad_fin: null,
    orden: 0,
    parent_id: null,
    ...parcial,
  };
}

describe("agruparPorPadre", () => {
  it("categorías sin madre quedan como nivel superior sin hijas", () => {
    const resultado = agruparPorPadre([cat({ id: "1", nombre: "Alimentos" })]);
    expect(resultado).toEqual([{ ...cat({ id: "1", nombre: "Alimentos" }), hijas: [] }]);
  });

  it("agrupa las subcategorías bajo su madre", () => {
    const madre = cat({ id: "p", nombre: "Coche y moto" });
    const hija1 = cat({ id: "h1", nombre: "Seguro coche", parent_id: "p" });
    const hija2 = cat({ id: "h2", nombre: "Seguro moto", parent_id: "p" });

    const resultado = agruparPorPadre([madre, hija1, hija2]);

    expect(resultado).toHaveLength(1);
    expect(resultado[0].id).toBe("p");
    expect(resultado[0].hijas.map((h) => h.id)).toEqual(["h1", "h2"]);
  });

  it("trata como nivel superior una categoría cuya madre ya no existe", () => {
    const huerfana = cat({ id: "h", nombre: "Huérfana", parent_id: "no-existe" });
    const resultado = agruparPorPadre([huerfana]);
    expect(resultado).toHaveLength(1);
    expect(resultado[0].id).toBe("h");
  });
});
