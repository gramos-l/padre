import { describe, expect, it } from "vitest";
import { avanzarMesHipoteca } from "./hipoteca";

describe("avanzarMesHipoteca", () => {
  it("con tipo 0%, la cuota fija amortiza el capital a partes iguales", () => {
    let capital = 1200;
    for (let mes = 0; mes < 12; mes++) {
      const resultado = avanzarMesHipoteca({ capitalPendiente: capital, cuotaFija: 100, tasaAnual: 0 });
      expect(resultado.cuota).toBe(100);
      expect(resultado.interes).toBe(0);
      capital = resultado.capitalPendiente;
    }
    expect(capital).toBe(0);
  });

  it("con capital pendiente a 0 no genera cuota ni intereses", () => {
    const resultado = avanzarMesHipoteca({ capitalPendiente: 0, cuotaFija: 500, tasaAnual: 0.03 });
    expect(resultado).toEqual({ capitalPendiente: 0, cuota: 0, interes: 0, amortizado: 0 });
  });

  it("con interés, parte de la cuota paga intereses y el resto amortiza", () => {
    const resultado = avanzarMesHipoteca({ capitalPendiente: 100000, cuotaFija: 500, tasaAnual: 0.03 });
    // interés del mes: 100000 * 0.03/12 = 250
    expect(resultado.interes).toBe(250);
    expect(resultado.amortizado).toBe(250);
    expect(resultado.capitalPendiente).toBe(100000 - 250);
  });

  it("no paga más de lo que queda (capital + intereses) en la última cuota", () => {
    // queda poco capital: 50 + su interés, por debajo de la cuota fija de 500
    const resultado = avanzarMesHipoteca({ capitalPendiente: 50, cuotaFija: 500, tasaAnual: 0.12 });
    const interesEsperado = 50 * 0.01; // 0.12/12
    expect(resultado.cuota).toBeCloseTo(50 + interesEsperado, 6);
    expect(resultado.capitalPendiente).toBeCloseTo(0, 6);
  });

  it("si la cuota fija no cubre ni los intereses, el capital pendiente puede crecer", () => {
    const resultado = avanzarMesHipoteca({ capitalPendiente: 100000, cuotaFija: 10, tasaAnual: 0.12 });
    // interés del mes: 100000 * 0.01 = 1000, muy por encima de la cuota de 10
    expect(resultado.cuota).toBe(10);
    expect(resultado.capitalPendiente).toBeGreaterThan(100000);
  });
});
