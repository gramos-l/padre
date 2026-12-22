import { describe, expect, it } from "vitest";
import { aplicarReglas, parseFecha, parseImporte } from "./import";

describe("aplicarReglas", () => {
  const reglas = [
    { patron: "MERCADONA", categoria_id: "alimentos" },
    { patron: "netflix", categoria_id: "netflix" },
  ];

  it("encuentra la categoría sin distinguir mayúsculas", () => {
    expect(aplicarReglas("COMPRA MERCADONA 1234", reglas)).toBe("alimentos");
    expect(aplicarReglas("pago netflix.com", reglas)).toBe("netflix");
  });

  it("devuelve null si ninguna regla coincide", () => {
    expect(aplicarReglas("TRANSFERENCIA VARIOS", reglas)).toBeNull();
  });

  it("usa la primera regla que coincide, en orden", () => {
    const resultado = aplicarReglas("MERCADONA", [
      { patron: "MERCADONA", categoria_id: "primera" },
      { patron: "MERCADONA", categoria_id: "segunda" },
    ]);
    expect(resultado).toBe("primera");
  });
});

describe("parseImporte", () => {
  it("interpreta formato español con miles y decimales", () => {
    expect(parseImporte("1.234,56")).toBe(1234.56);
  });

  it("interpreta coma decimal sin miles", () => {
    expect(parseImporte("45,90")).toBe(45.9);
  });

  it("interpreta formato estándar con punto decimal", () => {
    expect(parseImporte("45.90")).toBe(45.9);
  });

  it("interpreta importes negativos y con símbolo de euro", () => {
    expect(parseImporte("-12,50 €")).toBe(-12.5);
  });

  it("devuelve null si no es numérico", () => {
    expect(parseImporte("abc")).toBeNull();
    expect(parseImporte("")).toBeNull();
  });
});

describe("parseFecha", () => {
  it("convierte dd/mm/yyyy a iso", () => {
    expect(parseFecha("05/03/2027")).toBe("2027-03-05");
  });

  it("convierte dd-mm-yyyy a iso", () => {
    expect(parseFecha("5-3-2027")).toBe("2027-03-05");
  });

  it("deja un valor ya en iso sin tocar", () => {
    expect(parseFecha("2027-03-05")).toBe("2027-03-05");
  });

  it("devuelve null si el formato no se reconoce", () => {
    expect(parseFecha("marzo 2027")).toBeNull();
  });
});
