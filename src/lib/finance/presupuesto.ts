import type { Categoria, ParametrosPresupuesto } from "./types";

function edad(fechaNacimientoISO: string, year: number, month: number): number {
  const nacimiento = new Date(fechaNacimientoISO);
  const nacYear = nacimiento.getUTCFullYear();
  const nacMonth = nacimiento.getUTCMonth() + 1;
  let edad = year - nacYear;
  if (month < nacMonth) edad -= 1;
  return edad;
}

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/**
 * Previsto mensual de una categoría, replicando la hoja "Presupuesto" del Excel:
 * la inflación se aplica una vez por año natural (cada enero) desde el inicio
 * de la simulación, y los gastos de periodicidad "año" se reparten entre 12
 * meses en vez de cargarse de golpe.
 */
export function calcularPresupuestoCategoria(
  categoria: Pick<Categoria, "importe_base" | "periodicidad" | "edad_fin">,
  params: ParametrosPresupuesto,
  year: number,
  month: number,
): number {
  if (categoria.edad_fin !== null && params.fecha_nacimiento) {
    if (edad(params.fecha_nacimiento, year, month) > categoria.edad_fin) {
      return 0;
    }
  }

  const inicio = new Date(params.mes_inicio_simulacion);
  const aniosTranscurridos = Math.max(0, year - inicio.getUTCFullYear());
  const factorInflacion = Math.pow(1 + params.inflacion_anual, aniosTranscurridos);

  const baseMensual = categoria.periodicidad === "año" ? categoria.importe_base / 12 : categoria.importe_base;

  return redondear(baseMensual * factorInflacion);
}
