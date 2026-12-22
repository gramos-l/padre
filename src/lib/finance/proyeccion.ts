import { calcularPresupuestoCategoria } from "./presupuesto";
import { avanzarMesHipoteca } from "./hipoteca";
import { calcularEdad, esMesAnteriorOIgual, sumarMeses } from "./months";
import type { Categoria, MesProyeccion, ParametrosProyeccion } from "./types";

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function esMismoMes(a: { year: number; month: number }, fechaISO: string | null): boolean {
  if (!fechaISO) return false;
  const [year, month] = fechaISO.slice(0, 7).split("-").map(Number);
  return a.year === year && a.month === month;
}

function calcularIngresosMes(
  params: ParametrosProyeccion,
  year: number,
  month: number,
  edad: number | null,
  jubilado: boolean,
): number {
  let total = 0;

  if (params.ingreso_transicion_ultimo_mes) {
    const [finY, finM] = params.ingreso_transicion_ultimo_mes.slice(0, 7).split("-").map(Number);
    if (esMesAnteriorOIgual({ year, month }, { year: finY, month: finM })) {
      total += params.ingreso_transicion_importe;
    }
  }

  if (jubilado) {
    const [jubY] = params.fecha_jubilacion!.slice(0, 4).split("-").map(Number);
    const aniosRevalorizados = Math.max(0, year - jubY);
    total += params.pension_neta_mensual * Math.pow(1 + params.pension_revalorizacion_anual, aniosRevalorizados);
  }

  if (esMismoMes({ year, month }, params.indemnizacion_mes)) {
    total += params.indemnizacion_neta * (1 - params.indemnizacion_impuestos);
  }

  if (jubilado && esMismoMes({ year, month }, params.fecha_jubilacion)) {
    total += params.plan_ahorro_bbva_importe * (1 - params.plan_ahorro_bbva_impuestos);
  }

  return total;
}

function calcularGastoMes(params: ParametrosProyeccion, categorias: Categoria[], year: number, month: number): number {
  if (params.modo_gasto === "categorias") {
    return categorias
      .filter((c) => c.grupo !== "sin_clasificar" && c.grupo !== "ingreso")
      .reduce((acc, cat) => acc + calcularPresupuestoCategoria(cat, params, year, month), 0);
  }

  if (params.modo_gasto === "fijo_4500" || params.modo_gasto === "fijo_5000") {
    const base = params.modo_gasto === "fijo_4500" ? 4500 : 5000;
    return calcularPresupuestoCategoria(
      { importe_base: base, periodicidad: "mes", edad_fin: null },
      params,
      year,
      month,
    );
  }

  // fijo_a_medida
  if (!params.gasto_fijo_a_medida_importe || !params.gasto_fijo_a_medida_desde) return 0;
  const [desdeY, desdeM] = params.gasto_fijo_a_medida_desde.slice(0, 7).split("-").map(Number);
  if (!esMesAnteriorOIgual({ year: desdeY, month: desdeM }, { year, month })) return 0;
  const aniosTranscurridos = Math.max(0, year - desdeY);
  return redondear(
    params.gasto_fijo_a_medida_importe * Math.pow(1 + params.gasto_fijo_a_medida_subida_anual, aniosTranscurridos),
  );
}

/**
 * Proyección mes a mes del dinero disponible, equivalente a la hoja
 * "Proyección" del Excel: ingresos por etapas (transición, pensión,
 * indemnización, plan de ahorro), hipoteca con tramo fijo→variable y
 * cancelación anticipada opcional, gasto (por categorías o un escenario de
 * gasto fijo) y rentabilidad compuesta solo sobre saldo positivo.
 */
export function calcularProyeccion(
  params: ParametrosProyeccion,
  categorias: Categoria[],
  mesesTotales: number,
): MesProyeccion[] {
  const filas: MesProyeccion[] = [];

  let dineroDisponible = params.dinero_disponible_inicio;
  let capitalPendiente = params.hipoteca_capital_pendiente;
  let mesesRestantesHipoteca = params.hipoteca_meses_restantes ?? 0;

  for (let i = 0; i < mesesTotales; i++) {
    const { year, month } = sumarMeses(params.mes_inicio_simulacion, i);
    const edad = params.fecha_nacimiento ? calcularEdad(params.fecha_nacimiento, year, month) : null;
    const jubilado = params.fecha_jubilacion
      ? (() => {
          const [jY, jM] = params.fecha_jubilacion!.slice(0, 7).split("-").map(Number);
          return esMesAnteriorOIgual({ year: jY, month: jM }, { year, month });
        })()
      : false;

    const ingresos = calcularIngresosMes(params, year, month, edad, jubilado);
    const gasto = calcularGastoMes(params, categorias, year, month);

    let cuotaHipoteca = 0;
    let costoCancelacion = 0;
    if (capitalPendiente > 0 && mesesRestantesHipoteca > 0) {
      const [finFijoY, finFijoM] = params.hipoteca_tipo_fijo_hasta
        ? params.hipoteca_tipo_fijo_hasta.slice(0, 7).split("-").map(Number)
        : [Infinity, 12];
      const tasaAnual = esMesAnteriorOIgual({ year, month }, { year: finFijoY, month: finFijoM })
        ? params.hipoteca_tipo_fijo
        : params.hipoteca_tipo_variable;

      const resultado = avanzarMesHipoteca({ capitalPendiente, mesesRestantes: mesesRestantesHipoteca, tasaAnual });
      cuotaHipoteca = resultado.cuota;
      capitalPendiente = resultado.capitalPendiente;
      mesesRestantesHipoteca -= 1;

      if (capitalPendiente > 0 && esMismoMes({ year, month }, params.hipoteca_cancelar_en)) {
        costoCancelacion = redondear(capitalPendiente * (1 + params.hipoteca_comision_cancelacion));
        capitalPendiente = 0;
        mesesRestantesHipoteca = 0;
      }
    }

    const rentabilidad = dineroDisponible > 0 ? redondear((dineroDisponible * params.rentabilidad_anual) / 12) : 0;

    dineroDisponible = redondear(dineroDisponible + ingresos - gasto - cuotaHipoteca + rentabilidad - costoCancelacion);

    filas.push({
      mes: i,
      year,
      month,
      edad,
      jubilado,
      ingresos: redondear(ingresos),
      gasto: redondear(gasto),
      cuotaHipoteca: redondear(cuotaHipoteca),
      capitalPendiente: redondear(capitalPendiente),
      rentabilidad,
      dineroDisponible,
      agotado: dineroDisponible < 0,
    });
  }

  return filas;
}
