export type EstadoHipoteca = { capitalPendiente: number; cuota: number; interes: number; amortizado: number };

/**
 * Avanza la hipoteca un mes. A diferencia de un préstamo con cuota fija
 * calculada por amortización, aquí la cuota es la que el usuario haya
 * puesto en la categoría "Hipoteca" (cuotaFija): no se recalcula al
 * cambiar de tipo fijo a variable, solo se limita a no superar lo que
 * queda por pagar (capital + intereses de ese mes).
 */
export function avanzarMesHipoteca(params: {
  capitalPendiente: number;
  cuotaFija: number;
  tasaAnual: number;
}): EstadoHipoteca {
  const { capitalPendiente, cuotaFija, tasaAnual } = params;
  if (capitalPendiente <= 0) {
    return { capitalPendiente: 0, cuota: 0, interes: 0, amortizado: 0 };
  }

  const interes = capitalPendiente * (tasaAnual / 12);
  const capitalConIntereses = capitalPendiente + interes;
  const cuota = Math.min(cuotaFija, capitalConIntereses);
  const nuevoCapital = Math.max(0, capitalConIntereses - cuota);

  return { capitalPendiente: nuevoCapital, cuota, interes, amortizado: cuota - interes };
}
