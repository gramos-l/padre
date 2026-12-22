import { describe, expect, it } from "vitest";
import { calcularProyeccion } from "./proyeccion";
import type { Categoria, ParametrosProyeccion } from "./types";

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
    hipoteca_tipo_fijo: 0,
    hipoteca_tipo_fijo_hasta: null,
    hipoteca_tipo_variable: 0,
    hipoteca_cancelar_en: null,
    hipoteca_comision_cancelacion: 0,

    coche_moto_baja_desde_edad: null,
    coche_moto_reduccion: null,
    ocio_cambia_desde_edad: null,
    ocio_importe_nuevo: null,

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

function categoria(overrides: Partial<Categoria> & Pick<Categoria, "id">): Categoria {
  return {
    nombre: "Categoría",
    grupo: "fijo",
    importe_base: 0,
    periodicidad: "mes",
    edad_fin: null,
    orden: 0,
    parent_id: null,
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

  it("aplica el tipo mensual compuesto equivalente, no el anual entre 12", () => {
    const filas = calcularProyeccion(paramsBase({ dinero_disponible_inicio: 1200, rentabilidad_anual: 0.12 }), [], 1);
    const tasaEsperada = Math.pow(1.12, 1 / 12) - 1;
    expect(filas[0].rentabilidad).toBeCloseTo(1200 * tasaEsperada, 2);
    // el tipo mensual compuesto es algo menor que simplemente 12%/12 = 1%
    expect(filas[0].rentabilidad).toBeLessThan(12);
  });

  it("la pensión empieza a cobrarse el mes de jubilación, no antes", () => {
    const filas = calcularProyeccion(
      paramsBase({ fecha_jubilacion: "2027-04-01", pension_neta_mensual: 500 }),
      [],
      6,
    );
    expect(filas.map((f) => f.ingresos)).toEqual([0, 0, 0, 500, 500, 500]);
    expect(filas.map((f) => f.jubilado)).toEqual([false, false, false, true, true, true]);
  });

  it("el ingreso de transición deja de cobrarse tras su último mes", () => {
    const filas = calcularProyeccion(
      paramsBase({ ingreso_transicion_importe: 300, ingreso_transicion_ultimo_mes: "2027-03-01" }),
      [],
      5,
    );
    expect(filas.map((f) => f.ingresos)).toEqual([300, 300, 300, 0, 0]);
  });

  it("la indemnización se cobra una sola vez, neta de impuestos", () => {
    const filas = calcularProyeccion(
      paramsBase({ indemnizacion_neta: 10000, indemnizacion_impuestos: 0.2, indemnizacion_mes: "2027-03-01" }),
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

  it("un cobro adicional (extra_income) se cobra una sola vez, neto de impuestos", () => {
    const filas = calcularProyeccion(paramsBase(), [], 4, [{ importe: 2000, impuestos: 0.25, mes: "2027-02-01" }]);
    expect(filas.map((f) => f.ingresos)).toEqual([0, 1500, 0, 0]);
  });

  describe("hipoteca", () => {
    const categorias: Categoria[] = [
      categoria({ id: "hip", nombre: "Hipoteca", grupo: "hipoteca", importe_base: 100 }),
    ];

    it("la cuota es la de la categoría Hipoteca, constante, no se recalcula por amortización", () => {
      const filas = calcularProyeccion(
        paramsBase({ hipoteca_capital_pendiente: 1200, hipoteca_tipo_fijo: 0 }),
        categorias,
        12,
      );
      expect(filas.every((f) => f.cuotaHipoteca === 100)).toBe(true);
      expect(filas[11].capitalPendiente).toBe(0);
    });

    it("la cuota no cambia al pasar de tipo fijo a variable, solo cambia cuánto amortiza", () => {
      const filas = calcularProyeccion(
        paramsBase({
          hipoteca_capital_pendiente: 100000,
          hipoteca_tipo_fijo: 0,
          hipoteca_tipo_fijo_hasta: "2027-06-01",
          hipoteca_tipo_variable: 0.12,
        }),
        categorias,
        12,
      );
      expect(filas[0].cuotaHipoteca).toBe(100);
      expect(filas[6].cuotaHipoteca).toBe(100);
      // con tipo variable alto, menos cuota amortiza capital (o incluso crece)
      expect(filas[6].capitalPendiente).toBeGreaterThan(filas[5].capitalPendiente - 100);
    });

    it("cancelar la hipoteca paga el capital pendiente más la comisión de golpe", () => {
      const filas = calcularProyeccion(
        paramsBase({
          modo_gasto: "categorias",
          dinero_disponible_inicio: 10000,
          hipoteca_capital_pendiente: 1200,
          hipoteca_tipo_fijo: 0,
          hipoteca_cancelar_en: "2027-03-01",
          hipoteca_comision_cancelacion: 0.1,
        }),
        categorias,
        6,
      );
      // en marzo (índice 2) se cancela: quedaban 1000 tras enero y febrero
      // (1200 - 100 - 100); comisión: 1000 * 1.1 = 1100. Ese mes no se paga
      // además la cuota normal.
      expect(filas[2].capitalPendiente).toBe(0);
      expect(filas[2].cuotaHipoteca).toBe(0);
      expect(filas[3].capitalPendiente).toBe(0);
      expect(filas[3].cuotaHipoteca).toBe(0);
      expect(filas[2].dineroDisponible).toBe(10000 - 200 - 1100);
    });

    it("en modo de gasto fijo, la cuota de la hipoteca no se resta aparte (ya está incluida)", () => {
      const filas = calcularProyeccion(
        paramsBase({
          dinero_disponible_inicio: 10000,
          hipoteca_capital_pendiente: 1200,
          hipoteca_tipo_fijo: 0,
          modo_gasto: "fijo_a_medida",
          gasto_fijo_a_medida_importe: 500,
          gasto_fijo_a_medida_desde: "2027-01-01",
        }),
        categorias,
        1,
      );
      // se muestra la cuota real (100) para transparencia, pero el gasto
      // total restado es solo el fijo (500), sin sumar la cuota aparte
      expect(filas[0].cuotaHipoteca).toBe(100);
      expect(filas[0].gasto).toBe(500);
      expect(filas[0].dineroDisponible).toBe(10000 - 500);
    });
  });

  describe("gasto por categorías con reglas de edad", () => {
    it("reduce el gasto de coche y moto a partir de cierta edad", () => {
      const categorias: Categoria[] = [
        categoria({ id: "c1", nombre: "Seguro coche", grupo: "coche_moto", importe_base: 100 }),
      ];
      const filas = calcularProyeccion(
        paramsBase({
          fecha_nacimiento: "1990-01-01",
          mes_inicio_simulacion: "2029-01-01", // cumple 39 en 2029
          coche_moto_baja_desde_edad: 40,
          coche_moto_reduccion: 0.3,
          modo_gasto: "categorias",
        }),
        categorias,
        24,
      );
      expect(filas[0].gasto).toBe(100); // 2029, todavía 39
      const filaCon40 = filas.find((f) => f.edad === 40)!;
      expect(filaCon40.gasto).toBeCloseTo(70, 6);
    });

    it("sustituye el gasto de ocio por un importe fijo a partir de cierta edad", () => {
      const categorias: Categoria[] = [
        categoria({ id: "o1", nombre: "Ocio", grupo: "ocio_variable", importe_base: 300 }),
      ];
      const filas = calcularProyeccion(
        paramsBase({
          fecha_nacimiento: "1990-01-01",
          mes_inicio_simulacion: "2029-01-01",
          ocio_cambia_desde_edad: 40,
          ocio_importe_nuevo: 150,
          modo_gasto: "categorias",
        }),
        categorias,
        24,
      );
      expect(filas[0].gasto).toBe(300);
      const filaCon40 = filas.find((f) => f.edad === 40)!;
      expect(filaCon40.gasto).toBe(150);
    });
  });
});
