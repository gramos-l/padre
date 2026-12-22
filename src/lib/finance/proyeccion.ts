import { calcularPresupuestoCategoria } from "./presupuesto";
import { avanzarMesHipoteca } from "./hipoteca";
import { calcularEdad, esMesAnteriorOIgual, sumarMeses } from "./months";
import type { Categoria, CobroExtra, MesProyeccion, ParametrosProyeccion } from "./types";

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function esMismoMes(a: { year: number; month: number }, fechaISO: string | null): boolean {
  if (!fechaISO) return false;
  const [year, month] = fechaISO.slice(0, 7).split("-").map(Number);
  return a.year === year && a.month === month;
}

/** Cuota mensual fija de la hipoteca: la que tenga la categoría "Hipoteca", sin inflactar. */
function cuotaFijaHipoteca(categorias: Categoria[]): number {
  return categorias
    .filter((c) => c.grupo === "hipoteca")
    .reduce((acc, c) => acc + (c.periodicidad === "año" ? c.importe_base / 12 : c.importe_base), 0);
}

function calcularIngresosEtapas(
  params: ParametrosProyeccion,
  year: number,
  month: number,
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

  return total;
}

function calcularOtrosIngresos(
  params: ParametrosProyeccion,
  cobrosExtra: CobroExtra[],
  year: number,
  month: number,
  jubilado: boolean,
): number {
  let total = 0;

  if (esMismoMes({ year, month }, params.indemnizacion_mes)) {
    total += params.indemnizacion_neta * (1 - params.indemnizacion_impuestos);
  }
  if (jubilado && esMismoMes({ year, month }, params.fecha_jubilacion)) {
    total += params.plan_ahorro_bbva_importe * (1 - params.plan_ahorro_bbva_impuestos);
  }
  for (const cobro of cobrosExtra) {
    if (esMismoMes({ year, month }, cobro.mes)) {
      total += cobro.importe * (1 - cobro.impuestos);
    }
  }

  return total;
}

/** Gasto por categorías (sin hipoteca), con las reglas de edad del Excel. */
function calcularGastoCategorias(
  params: ParametrosProyeccion,
  categorias: Categoria[],
  year: number,
  month: number,
  edad: number | null,
): number {
  const sumaGrupo = (grupo: Categoria["grupo"]) =>
    categorias
      .filter((c) => c.grupo === grupo)
      .reduce((acc, c) => acc + calcularPresupuestoCategoria(c, params, year, month), 0);

  const fijo = sumaGrupo("fijo");

  const cocheMotoBase = sumaGrupo("coche_moto");
  const factorCocheMoto =
    edad !== null && params.coche_moto_baja_desde_edad !== null && edad >= params.coche_moto_baja_desde_edad
      ? 1 - (params.coche_moto_reduccion ?? 0)
      : 1;

  let ocio: number;
  if (edad !== null && params.ocio_cambia_desde_edad !== null && edad >= params.ocio_cambia_desde_edad) {
    ocio = params.ocio_importe_nuevo ?? 0;
  } else {
    ocio = sumaGrupo("ocio_variable");
  }

  return fijo + cocheMotoBase * factorCocheMoto + ocio;
}

function calcularGastoFijoAMedida(params: ParametrosProyeccion, year: number, month: number): number {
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
 * "Proyección" del Excel.
 *
 * Puntos que no son obvios a simple vista:
 * - La cuota de la hipoteca es la que tenga la categoría "Hipoteca"
 *   (constante, sin inflación); no se recalcula con una fórmula de
 *   amortización ni al cambiar de tipo fijo a variable — el tipo solo
 *   afecta a qué parte de esa cuota fija es interés y cuánto amortiza.
 * - En los escenarios de "gasto fijo" (4.500 €, 5.000 € o a medida), ese
 *   importe ya incluye la hipoteca, así que no se resta otra vez aparte.
 * - La rentabilidad usa el tipo mensual equivalente compuesto
 *   ((1+anual)^(1/12)-1), no el anual dividido entre 12.
 */
export function calcularProyeccion(
  params: ParametrosProyeccion,
  categorias: Categoria[],
  mesesTotales: number,
  cobrosExtra: CobroExtra[] = [],
): MesProyeccion[] {
  const filas: MesProyeccion[] = [];
  const cuotaFija = cuotaFijaHipoteca(categorias);
  const tasaMensualRentabilidad = Math.pow(1 + params.rentabilidad_anual, 1 / 12) - 1;

  let dineroDisponible = params.dinero_disponible_inicio;
  let capitalPendiente = params.hipoteca_capital_pendiente;

  for (let i = 0; i < mesesTotales; i++) {
    const { year, month } = sumarMeses(params.mes_inicio_simulacion, i);
    const edad = params.fecha_nacimiento ? calcularEdad(params.fecha_nacimiento, year, month) : null;
    const jubilado = params.fecha_jubilacion
      ? (() => {
          const [jY, jM] = params.fecha_jubilacion!.slice(0, 7).split("-").map(Number);
          return esMesAnteriorOIgual({ year: jY, month: jM }, { year, month });
        })()
      : false;

    const ingresos = calcularIngresosEtapas(params, year, month, jubilado) + calcularOtrosIngresos(params, cobrosExtra, year, month, jubilado);

    let cuotaHipoteca = 0;
    let costoCancelacion = 0;
    if (capitalPendiente > 0) {
      const cancelaEsteMes = esMismoMes({ year, month }, params.hipoteca_cancelar_en);

      if (cancelaEsteMes) {
        costoCancelacion = redondear(capitalPendiente * (1 + params.hipoteca_comision_cancelacion));
        capitalPendiente = 0;
      } else {
        const [finFijoY, finFijoM] = params.hipoteca_tipo_fijo_hasta
          ? params.hipoteca_tipo_fijo_hasta.slice(0, 7).split("-").map(Number)
          : [Infinity, 12];
        const tasaAnual = esMesAnteriorOIgual({ year, month }, { year: finFijoY, month: finFijoM })
          ? params.hipoteca_tipo_fijo
          : params.hipoteca_tipo_variable;

        const resultado = avanzarMesHipoteca({ capitalPendiente, cuotaFija, tasaAnual });
        cuotaHipoteca = resultado.cuota;
        capitalPendiente = resultado.capitalPendiente;
      }
    }

    let gastoTotal: number;
    if (params.modo_gasto === "categorias") {
      gastoTotal = calcularGastoCategorias(params, categorias, year, month, edad) + cuotaHipoteca + costoCancelacion;
    } else if (params.modo_gasto === "fijo_4500" || params.modo_gasto === "fijo_5000") {
      const base = params.modo_gasto === "fijo_4500" ? 4500 : 5000;
      const inicioY = Number(params.mes_inicio_simulacion.slice(0, 4));
      const aniosTranscurridos = Math.max(0, year - inicioY);
      gastoTotal =
        redondear(base * Math.pow(1 + params.gasto_fijo_a_medida_subida_anual, aniosTranscurridos)) + costoCancelacion;
    } else {
      gastoTotal = calcularGastoFijoAMedida(params, year, month) + costoCancelacion;
    }

    const rentabilidad = dineroDisponible > 0 ? redondear(dineroDisponible * tasaMensualRentabilidad) : 0;

    dineroDisponible = redondear(dineroDisponible + ingresos - gastoTotal + rentabilidad);

    filas.push({
      mes: i,
      year,
      month,
      edad,
      jubilado,
      ingresos: redondear(ingresos),
      gasto: redondear(gastoTotal),
      cuotaHipoteca: redondear(cuotaHipoteca),
      capitalPendiente: redondear(capitalPendiente),
      rentabilidad,
      dineroDisponible,
      agotado: dineroDisponible < 0,
    });
  }

  return filas;
}
