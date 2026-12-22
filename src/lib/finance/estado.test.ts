import { describe, expect, it } from "vitest";
import { calcularEstado } from "./estado";

describe("calcularEstado", () => {
  it("dentro cuando se gasta igual o menos de lo previsto", () => {
    expect(calcularEstado(80, 100, 0.1)).toBe("dentro");
    expect(calcularEstado(100, 100, 0.1)).toBe("dentro");
  });

  it("aviso dentro del margen por encima de lo previsto", () => {
    expect(calcularEstado(105, 100, 0.1)).toBe("aviso");
  });

  it("por encima fuera del margen de aviso", () => {
    expect(calcularEstado(115, 100, 0.1)).toBe("por_encima");
  });

  it("por encima cuando no hay previsto pero sí gasto", () => {
    expect(calcularEstado(10, 0, 0.1)).toBe("por_encima");
  });

  it("dentro cuando no hay previsto ni gasto", () => {
    expect(calcularEstado(0, 0, 0.1)).toBe("dentro");
  });

  it("dentro cuando el gasto neto es negativo (un ingreso en la categoría supera al gasto)", () => {
    expect(calcularEstado(-20, 100, 0.1)).toBe("dentro");
  });
});
