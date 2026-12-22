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

describe("sumarMeses", () => {
  it("suma meses dentro del mismo año", () => {
    expect(sumarMeses("2026-01-15", 5)).toEqual({ year: 2026, month: 6 });
  });

  it("cruza al año siguiente", () => {
    expect(sumarMeses("2026-11-01", 3)).toEqual({ year: 2027, month: 2 });
  });

  it("admite restar meses (n negativo)", () => {
    expect(sumarMeses("2026-02-01", -3)).toEqual({ year: 2025, month: 11 });
  });

  it("0 meses devuelve el mismo año/mes", () => {
    expect(sumarMeses("2026-06-10", 0)).toEqual({ year: 2026, month: 6 });
  });
});

describe("calcularEdad", () => {
  it("calcula la edad cuando ya ha pasado el cumpleaños este año", () => {
    expect(calcularEdad("1990-03-15", 2026, 6)).toBe(36);
  });

  it("todavía no resta el año si no ha llegado el mes de cumpleaños", () => {
    expect(calcularEdad("1990-09-15", 2026, 6)).toBe(35);
  });

  it("cumple años justo en el mes de nacimiento", () => {
    expect(calcularEdad("1990-06-01", 2026, 6)).toBe(36);
  });
});

describe("esMesAnteriorOIgual", () => {
  it("es true cuando los meses son iguales", () => {
    expect(esMesAnteriorOIgual({ year: 2026, month: 6 }, { year: 2026, month: 6 })).toBe(true);
  });

  it("es true cuando a es anterior a b en el mismo año", () => {
    expect(esMesAnteriorOIgual({ year: 2026, month: 3 }, { year: 2026, month: 6 })).toBe(true);
  });

  it("es true cuando a es de un año anterior", () => {
    expect(esMesAnteriorOIgual({ year: 2025, month: 12 }, { year: 2026, month: 1 })).toBe(true);
  });

  it("es false cuando a es posterior a b", () => {
    expect(esMesAnteriorOIgual({ year: 2026, month: 7 }, { year: 2026, month: 6 })).toBe(false);
  });
});
