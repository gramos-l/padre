import { describe, expect, it } from "vitest";
import { calcularProyeccion } from "./proyeccion";
import type { ParametrosProyeccion } from "./types";

function paramsBase(overrides: Partial<ParametrosProyeccion> = {}): ParametrosProyeccion {
  return {
    fecha_nacimiento: null,
    mes_inicio_simulacion: "2027-01-01",
    inflacion_anual: 0,
    fecha_jubilacion: null,
    simular_hasta_edad: 90,

    ingreso_transicion_importe: 0,
    ingreso_transicion_ultimo_mes: null,
    pension_neta_mensual: 0,
    pension_revalorizacion_anual: 0,
    indemnizacion_neta: 0,
    indemnizacion_mes: null,
    indemnizacion_impuestos: 0,
    plan_ahorro_bbva_importe: 0,
    plan_ahorro_bbva_impuestos: 0,

    hipoteca_capital_pendiente: 0,
    hipoteca_meses_restantes: null,
    hipoteca_tipo_fijo: 0,
    hipoteca_tipo_fijo_hasta: null,
    hipoteca_tipo_variable: 0,
    hipoteca_cancelar_en: null,
    hipoteca_comision_cancelacion: 0,

    dinero_disponible_inicio: 0,
    rentabilidad_anual: 0,
    margen_aviso: 0.1,

    modo_gasto: "fijo_a_medida",
    gasto_fijo_a_medida_importe: 0,
    gasto_fijo_a_medida_desde: "2027-01-01",
    gasto_fijo_a_medida_subida_anual: 0,
    ...overrides,
  };
}

describe("calcularProyeccion", () => {
  it("sin ingresos ni gastos, el dinero disponible no cambia", () => {
    const filas = calcularProyeccion(paramsBase({ dinero_disponible_inicio: 1000 }), [], 6);
    expect(filas.every((f) => f.dineroDisponible === 1000)).toBe(true);
  });

  it("un gasto fijo mensual descuenta cada mes", () => {
    const filas = calcularProyeccion(
      paramsBase({ dinero_disponible_inicio: 1000, gasto_fijo_a_medida_importe: 100 }),
      [],
      5,
    );
    expect(filas.map((f) => f.dineroDisponible)).toEqual([900, 800, 700, 600, 500]);
  });

  it("detecta el mes en que el dinero se agota", () => {
    const filas = calcularProyeccion(
      paramsBase({ dinero_disponible_inicio: 250, gasto_fijo_a_medida_importe: 100 }),
      [],
      4,
    );
    expect(filas.map((f) => f.agotado)).toEqual([false, false, true, true]);
  });

  it("la rentabilidad solo se aplica sobre saldo positivo", () => {
    const filas = calcularProyeccion(
      paramsBase({ dinero_disponible_inicio: -100, rentabilidad_anual: 0.12 }),
      [],
      2,
    );
    expect(filas[0].rentabilidad).toBe(0);
  });

  it("aplica rentabilidad mensual compuesta sobre saldo positivo", () => {
    const filas = calcularProyeccion(paramsBase({ dinero_disponible_inicio: 1200, rentabilidad_anual: 0.12 }), [], 1);
    // 1200 * (0.12/12) = 12
    expect(filas[0].rentabilidad).toBe(12);
    expect(filas[0].dineroDisponible).toBe(1212);
  });

  it("la pensión empieza a cobrarse el mes de jubilación, no antes", () => {
    const filas = calcularProyeccion(
      paramsBase({
        fecha_jubilacion: "2027-04-01",
        pension_neta_mensual: 500,
      }),
      [],
      6,
    );
    expect(filas.map((f) => f.ingresos)).toEqual([0, 0, 0, 500, 500, 500]);
    expect(filas.map((f) => f.jubilado)).toEqual([false, false, false, true, true, true]);
  });

  it("el ingreso de transición deja de cobrarse tras su último mes", () => {
    const filas = calcularProyeccion(
      paramsBase({
        ingreso_transicion_importe: 300,
        ingreso_transicion_ultimo_mes: "2027-03-01",
      }),
      [],
      5,
    );
    expect(filas.map((f) => f.ingresos)).toEqual([300, 300, 300, 0, 0]);
  });

  it("la indemnización se cobra una sola vez, neta de impuestos", () => {
    const filas = calcularProyeccion(
      paramsBase({
        indemnizacion_neta: 10000,
        indemnizacion_impuestos: 0.2,
        indemnizacion_mes: "2027-03-01",
      }),
      [],
      5,
    );
    expect(filas.map((f) => f.ingresos)).toEqual([0, 0, 8000, 0, 0]);
  });

  it("el plan de ahorro se cobra solo en el mes de jubilación", () => {
    const filas = calcularProyeccion(
      paramsBase({
        fecha_jubilacion: "2027-03-01",
        plan_ahorro_bbva_importe: 5000,
        plan_ahorro_bbva_impuestos: 0.1,
      }),
      [],
      5,
    );
    expect(filas[2].ingresos).toBe(4500);
    expect(filas[3].ingresos).toBe(0);
  });

  it("amortiza la hipoteca completamente en el plazo pactado (sin intereses)", () => {
    const filas = calcularProyeccion(
      paramsBase({
        hipoteca_capital_pendiente: 1200,
        hipoteca_meses_restantes: 12,
        hipoteca_tipo_fijo: 0,
      }),
      [],
      12,
    );
    expect(filas.every((f) => f.cuotaHipoteca === 100)).toBe(true);
    expect(filas[11].capitalPendiente).toBe(0);
  });

  it("recalcula la cuota al pasar de tipo fijo a variable", () => {
    const filas = calcularProyeccion(
      paramsBase({
        hipoteca_capital_pendiente: 1200,
        hipoteca_meses_restantes: 12,
        hipoteca_tipo_fijo: 0,
        hipoteca_tipo_fijo_hasta: "2027-06-01",
        hipoteca_tipo_variable: 0.12, // con intereses, la cuota ya no puede seguir siendo 100 fijo
      }),
      [],
      12,
    );
    const cuotaFija = filas[0].cuotaHipoteca;
    const cuotaVariable = filas[6].cuotaHipoteca;
    expect(cuotaFija).toBe(100);
    expect(cuotaVariable).not.toBe(100);
    expect(cuotaVariable).toBeGreaterThan(0);
  });

  it("cancelar la hipoteca paga el capital pendiente más la comisión de golpe", () => {
    const filas = calcularProyeccion(
      paramsBase({
        dinero_disponible_inicio: 10000,
        hipoteca_capital_pendiente: 1200,
        hipoteca_meses_restantes: 12,
        hipoteca_tipo_fijo: 0,
        hipoteca_cancelar_en: "2027-03-01",
        hipoteca_comision_cancelacion: 0.1,
      }),
      [],
      6,
    );
    // en marzo (índice 2) se paga primero la cuota normal de ese mes
    // (1000 -> 900 de capital) y sobre ese resto se aplica la comisión:
    // 900 * 1.1 = 990 de coste de cancelación
    expect(filas[2].capitalPendiente).toBe(0);
    expect(filas[3].capitalPendiente).toBe(0);
    expect(filas[3].cuotaHipoteca).toBe(0);
    // comprobamos el impacto total: 10000 - 3 cuotas de 100 - 990 de cancelación
    expect(filas[2].dineroDisponible).toBe(10000 - 300 - 990);
  });
});
