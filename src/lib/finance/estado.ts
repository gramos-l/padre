export type EstadoCategoria = "dentro" | "aviso" | "por_encima";

/**
 * Replica el semáforo de la hoja Dashboard del Excel. "Gastado" es el neto
 * de la categoría: un ingreso o devolución asignado a ella ya resta, así que
 * puede ser negativo.
 */
export function calcularEstado(gastado: number, previsto: number, margenAviso: number): EstadoCategoria {
  const desviacion = gastado - previsto;
  if (desviacion <= 0) return "dentro";
  if (gastado <= previsto * (1 + margenAviso)) return "aviso";
  return "por_encima";
}

export const ESTADO_LABEL: Record<EstadoCategoria, string> = {
  dentro: "Dentro",
  aviso: "Aviso",
  por_encima: "Por encima",
};
