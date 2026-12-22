/** Número de mes consecutivo desde un mes de referencia (0 = el mes de referencia). */
export function monthsBetween(from: { year: number; month: number }, to: { year: number; month: number }): number {
  return (to.year - from.year) * 12 + (to.month - from.month);
}
