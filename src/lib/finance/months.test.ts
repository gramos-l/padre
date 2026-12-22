import { describe, expect, it } from "vitest";
import { calcularEdad, esMesAnteriorOIgual, monthsBetween, rangoMes, sumarMeses } from "./months";

describe("monthsBetween", () => {
  it("es 0 para el mismo mes", () => {
    expect(monthsBetween({ year: 2027, month: 1 }, { year: 2027, month: 1 })).toBe(0);
  });

  it("cuenta meses dentro del mismo año", () => {
    expect(monthsBetween({ year: 2027, month: 1 }, { year: 2027, month: 6 })).toBe(5);
  });

  it("cuenta meses cruzando años", () => {
    expect(monthsBetween({ year: 2027, month: 11 }, { year: 2028, month: 2 })).toBe(3);
  });

  it("admite diferencias negativas", () => {
    expect(monthsBetween({ year: 2027, month: 6 }, { year: 2027, month: 1 })).toBe(-5);
  });
});

describe("rangoMes", () => {
  it("usa el mes indicado en formato YYYY-MM", () => {
    expect(rangoMes("2026-12")).toEqual({
      year: 2026,
      month: 12,
      inicio: "2026-12-01",
      inicioSiguiente: "2027-01-01",
      mesISO: "2026-12",
    });
  });

  it("gestiona el cambio de año que no es diciembre", () => {
    expect(rangoMes("2027-03").inicioSiguiente).toBe("2027-04-01");
  });

  it("usa el mes actual si no se indica ninguno", () => {
    const resultado = rangoMes(undefined, new Date(Date.UTC(2026, 11, 15)));
    expect(resultado.mesISO).toBe("2026-12");
  });

  it("usa el mes actual si el valor no tiene el formato esperado", () => {
    const resultado = rangoMes("no-es-un-mes", new Date(Date.UTC(2026, 11, 15)));
    expect(resultado.mesISO).toBe("2026-12");
  });
});
