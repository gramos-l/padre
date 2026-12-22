import { describe, expect, it } from "vitest";
import { monthsBetween } from "./months";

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
