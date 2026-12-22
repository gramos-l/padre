import { describe, expect, it } from "vitest";
import { calcularPresupuestoCategoria } from "./presupuesto";

const paramsBase = {
  fecha_nacimiento: "1990-06-15",
  mes_inicio_simulacion: "2027-01-01",
  inflacion_anual: 0,
};

describe("calcularPresupuestoCategoria", () => {
  it("categoría mensual sin inflación devuelve el importe base", () => {
    const resultado = calcularPresupuestoCategoria(
      { importe_base: 100, periodicidad: "mes", edad_fin: null },
      paramsBase,
      2027,
      1,
    );
    expect(resultado).toBe(100);
  });

  it("categoría anual se reparte entre 12 meses", () => {
    const resultado = calcularPresupuestoCategoria(
      { importe_base: 1200, periodicidad: "año", edad_fin: null },
      paramsBase,
      2027,
      1,
    );
    expect(resultado).toBe(100);
  });

  it("aplica la inflación compuesta por año natural transcurrido", () => {
    const params = { ...paramsBase, inflacion_anual: 0.1 };
    const resultado = calcularPresupuestoCategoria(
      { importe_base: 100, periodicidad: "mes", edad_fin: null },
      params,
      2029,
      3,
    );
    // 2 años completos transcurridos desde 2027 -> 100 * 1.1^2 = 121
    expect(resultado).toBe(121);
  });

  it("no aplica inflación dentro del mismo año de inicio", () => {
    const params = { ...paramsBase, inflacion_anual: 0.1 };
    const resultado = calcularPresupuestoCategoria(
      { importe_base: 100, periodicidad: "mes", edad_fin: null },
      params,
      2027,
      12,
    );
    expect(resultado).toBe(100);
  });

  it("corta el gasto a 0 cuando se supera la edad de fin", () => {
    const resultado = calcularPresupuestoCategoria(
      { importe_base: 100, periodicidad: "mes", edad_fin: 37 },
      paramsBase,
      2030, // cumple 40 en junio de 2030, antes de esta fecha (enero) ya tiene 39
      1,
    );
    expect(resultado).toBe(0);
  });

  it("mantiene el gasto mientras no se supere la edad de fin", () => {
    const resultado = calcularPresupuestoCategoria(
      { importe_base: 100, periodicidad: "mes", edad_fin: 40 },
      paramsBase,
      2030,
      1,
    );
    expect(resultado).toBe(100);
  });
});
