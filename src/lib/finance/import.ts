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
 * Convierte un importe a número, sea cual sea el convenio de separadores:
 * español ("1.234,56"), anglosajón ("1,234.56") o sin miles ("1234.56" /
 * "1234,56"). El separador que aparece más a la derecha es el decimal; el
 * otro, si existe, es de miles y se descarta. Devuelve null si no se puede
 * interpretar.
 */
export function parseImporte(texto: string): number | null {
  const limpio = texto.trim().replace(/[€\s]/g, "");
  if (limpio === "") return null;

  const ultimaComa = limpio.lastIndexOf(",");
  const ultimoPunto = limpio.lastIndexOf(".");
  let normalizado = limpio;

  if (ultimaComa !== -1 && ultimoPunto !== -1) {
    normalizado =
      ultimaComa > ultimoPunto
        ? limpio.replace(/\./g, "").replace(",", ".") // coma decimal, punto de miles
        : limpio.replace(/,/g, ""); // punto decimal, coma de miles
  } else if (ultimaComa !== -1) {
    normalizado = limpio.replace(",", ".");
  }

  const valor = Number(normalizado);
  return Number.isFinite(valor) ? valor : null;
}

/**
 * Limpia ruido típico de los extractos bancarios: la etiqueta "Fecha de
 * operación: dd-mm-yyyy" que algunos bancos anteponen al concepto real, y
 * los espacios de más de los campos de ancho fijo.
 */
export function limpiarConcepto(texto: string): string {
  return texto
    .replace(/fecha de operaci[oó]n:\s*\d{1,2}[/-]\d{1,2}[/-]\d{2,4}/i, "")
    .replace(/\s+/g, " ")
    .trim();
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

/**
 * Algunos bancos agrupan los movimientos de tarjeta por fecha de cobro, no
 * por fecha de compra, y esconden la fecha real dentro del concepto
 * ("Fecha de operación: dd-mm-yyyy..."). Si aparece, es más fiable que la
 * columna de fecha.
 */
export function extraerFechaDeOperacion(texto: string): string | null {
  const match = texto.match(/fecha de operaci[oó]n:\s*(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/i);
  if (!match) return null;
  const [, dia, mes, anioCorto] = match;
  const anio = anioCorto.length === 2 ? `20${anioCorto}` : anioCorto;
  return `${anio}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`;
}
