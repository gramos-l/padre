import { describe, expect, it } from "vitest";
import { avanzarMesHipoteca, cuotaFrancesa } from "./hipoteca";

describe("cuotaFrancesa", () => {
  it("con tipo 0% reparte el capital a partes iguales", () => {
    expect(cuotaFrancesa(1200, 0, 12)).toBe(100);
  });

  it("calcula la cuota estándar de amortización francesa", () => {
    // PMT = capital * i / (1 - (1+i)^-n), i mensual = 0.12/12 = 0.01
    expect(cuotaFrancesa(1000, 0.01, 12)).toBeCloseTo(88.8488, 3);
  });

  it("devuelve 0 si no queda capital o plazo", () => {
    expect(cuotaFrancesa(0, 0.01, 12)).toBe(0);
    expect(cuotaFrancesa(1000, 0.01, 0)).toBe(0);
  });
});

describe("avanzarMesHipoteca", () => {
  it("amortiza completamente un préstamo sin intereses en el plazo exacto", () => {
    let capital = 1200;
    for (let mes = 0; mes < 12; mes++) {
      const resultado = avanzarMesHipoteca({ capitalPendiente: capital, mesesRestantes: 12 - mes, tasaAnual: 0 });
      expect(resultado.cuota).toBeCloseTo(100, 6);
      capital = resultado.capitalPendiente;
    }
    expect(capital).toBeCloseTo(0, 6);
  });

  it("con capital pendiente a 0 no genera cuota ni intereses", () => {
    const resultado = avanzarMesHipoteca({ capitalPendiente: 0, mesesRestantes: 10, tasaAnual: 0.03 });
    expect(resultado).toEqual({ capitalPendiente: 0, cuota: 0, interes: 0, amortizado: 0 });
  });

  it("la primera cuota con interés amortiza menos capital que una sin interés", () => {
    const conInteres = avanzarMesHipoteca({ capitalPendiente: 100000, mesesRestantes: 240, tasaAnual: 0.03 });
    expect(conInteres.interes).toBeGreaterThan(0);
    expect(conInteres.amortizado).toBeLessThan(conInteres.cuota);
    expect(conInteres.amortizado + conInteres.interes).toBeCloseTo(conInteres.cuota, 6);
  });

  it("nunca deja el capital pendiente negativo en la última cuota", () => {
    const resultado = avanzarMesHipoteca({ capitalPendiente: 50, mesesRestantes: 1, tasaAnual: 0.03 });
    expect(resultado.capitalPendiente).toBeGreaterThanOrEqual(0);
  });
});
