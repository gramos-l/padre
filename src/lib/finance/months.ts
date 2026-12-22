/** Número de mes consecutivo desde un mes de referencia (0 = el mes de referencia). */
export function monthsBetween(from: { year: number; month: number }, to: { year: number; month: number }): number {
  return (to.year - from.year) * 12 + (to.month - from.month);
}

export type RangoMes = { year: number; month: number; inicio: string; inicioSiguiente: string; mesISO: string };

/**
 * Calcula el rango [inicio, inicioSiguiente) de un mes dado en formato
 * "YYYY-MM". Si no viene o no es válido, usa el mes actual.
 */
export function rangoMes(mesISO: string | undefined, ahora: Date = new Date()): RangoMes {
  const valido = mesISO && /^\d{4}-\d{2}$/.test(mesISO);
  const year = valido ? Number(mesISO!.slice(0, 4)) : ahora.getUTCFullYear();
  const month = valido ? Number(mesISO!.slice(5, 7)) : ahora.getUTCMonth() + 1;

  const inicio = `${year}-${String(month).padStart(2, "0")}-01`;
  const inicioSiguiente =
    month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, "0")}-01`;

  return { year, month, inicio, inicioSiguiente, mesISO: `${year}-${String(month).padStart(2, "0")}` };
}
