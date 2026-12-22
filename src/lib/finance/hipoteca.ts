/** Cuota mensual de un préstamo a tipo fijo (sistema de amortización francés). */
export function cuotaFrancesa(capital: number, tasaMensual: number, meses: number): number {
  if (meses <= 0 || capital <= 0) return 0;
  if (tasaMensual === 0) return capital / meses;
  const factor = Math.pow(1 + tasaMensual, meses);
  return (capital * tasaMensual * factor) / (factor - 1);
}

export type EstadoHipoteca = { capitalPendiente: number; cuota: number; interes: number; amortizado: number };

/**
 * Avanza la hipoteca un mes: calcula la cuota vigente (recalculándola si
 * toca cambiar de tipo fijo a variable o si cambia el plazo restante),
 * descuenta los intereses del mes y amortiza el resto a capital.
 */
export function avanzarMesHipoteca(params: {
  capitalPendiente: number;
  mesesRestantes: number;
  tasaAnual: number;
}): EstadoHipoteca {
  const { capitalPendiente, mesesRestantes, tasaAnual } = params;
  if (capitalPendiente <= 0 || mesesRestantes <= 0) {
    return { capitalPendiente: 0, cuota: 0, interes: 0, amortizado: 0 };
  }

  const tasaMensual = tasaAnual / 12;
  const cuota = cuotaFrancesa(capitalPendiente, tasaMensual, mesesRestantes);
  const interes = capitalPendiente * tasaMensual;
  const amortizado = Math.min(capitalPendiente, cuota - interes);
  const nuevoCapital = Math.max(0, capitalPendiente - amortizado);

  return { capitalPendiente: nuevoCapital, cuota, interes, amortizado };
}
