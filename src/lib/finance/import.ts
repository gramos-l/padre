export type ReglaCategoria = { patron: string; categoria_id: string };

/** Primera regla cuyo patrón aparece (sin distinguir mayúsculas) en el concepto. */
export function aplicarReglas(concepto: string, reglas: ReglaCategoria[]): string | null {
  const conceptoNormalizado = concepto.toLowerCase();
  for (const regla of reglas) {
    if (regla.patron.trim() === "") continue;
    if (conceptoNormalizado.includes(regla.patron.toLowerCase())) {
      return regla.categoria_id;
    }
  }
  return null;
}

/**
 * Convierte un importe en formato español ("1.234,56") o estándar ("1234.56")
 * a número. Devuelve null si no se puede interpretar.
 */
export function parseImporte(texto: string): number | null {
  const limpio = texto.trim().replace(/[€\s]/g, "");
  if (limpio === "") return null;

  let normalizado = limpio;
  const tieneComa = limpio.includes(",");
  const tienePunto = limpio.includes(".");

  if (tieneComa && tienePunto) {
    // Formato español: punto de miles, coma decimal -> "1.234,56"
    normalizado = limpio.replace(/\./g, "").replace(",", ".");
  } else if (tieneComa) {
    normalizado = limpio.replace(",", ".");
  }

  const valor = Number(normalizado);
  return Number.isFinite(valor) ? valor : null;
}

/** Convierte "dd/mm/yyyy" o "dd-mm-yyyy" a "yyyy-mm-dd"; si ya viene en ISO, la deja igual. */
export function parseFecha(texto: string): string | null {
  const limpio = texto.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(limpio)) return limpio;

  const match = limpio.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (!match) return null;
  const [, dia, mes, anio] = match;
  return `${anio}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`;
}
