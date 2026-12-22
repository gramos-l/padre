import type { CampoSpec } from "./ParamsSheet";

export const SECCIONES: { titulo: string; campos: CampoSpec[] }[] = [
  {
    titulo: "Personal",
    campos: [
      { name: "fecha_nacimiento", label: "Fecha de nacimiento", type: "date" },
      { name: "fecha_jubilacion", label: "Fecha de jubilación", type: "date" },
      { name: "simular_hasta_edad", label: "Simular hasta los (años)", type: "number" },
      { name: "mes_inicio_simulacion", label: "Inicio de la simulación", type: "date" },
    ],
  },
  {
    titulo: "Ingresos",
    campos: [
      { name: "ingreso_transicion_importe", label: "Ingreso mensual de transición (€)", type: "number" },
      { name: "ingreso_transicion_ultimo_mes", label: "Último mes con ese ingreso", type: "date" },
      { name: "pension_neta_mensual", label: "Pensión neta mensual (€)", type: "number" },
      { name: "pension_revalorizacion_anual", label: "Revalorización anual de la pensión (%)", type: "percent" },
      { name: "indemnizacion_neta", label: "Indemnización (€, antes de impuestos)", type: "number" },
      { name: "indemnizacion_mes", label: "Mes de cobro de la indemnización", type: "date" },
      { name: "indemnizacion_impuestos", label: "Impuestos sobre la indemnización (%)", type: "percent" },
      { name: "plan_ahorro_bbva_importe", label: "Plan de ahorro BBVA (€, antes de impuestos)", type: "number" },
      { name: "plan_ahorro_bbva_impuestos", label: "Impuestos sobre el plan BBVA (%)", type: "percent" },
    ],
  },
  {
    titulo: "Hipoteca",
    campos: [
      { name: "hipoteca_capital_pendiente", label: "Capital pendiente al inicio (€)", type: "number" },
      { name: "hipoteca_tipo_fijo", label: "Tipo fijo (%)", type: "percent" },
      { name: "hipoteca_tipo_fijo_hasta", label: "Tipo fijo hasta", type: "date" },
      { name: "hipoteca_tipo_variable", label: "Tipo variable después (%)", type: "percent" },
      { name: "hipoteca_cancelar_en", label: "Cancelar la hipoteca en (opcional)", type: "date" },
      { name: "hipoteca_comision_cancelacion", label: "Comisión de cancelación (%)", type: "percent" },
    ],
  },
  {
    titulo: "Gastos que cambian con la edad",
    campos: [
      { name: "coche_moto_baja_desde_edad", label: "Coche y moto: bajan desde los (años)", type: "number" },
      { name: "coche_moto_reduccion", label: "Coche y moto: reducción (%)", type: "percent" },
      { name: "ocio_cambia_desde_edad", label: "Ocio: pasa a otro importe desde los (años)", type: "number" },
      { name: "ocio_importe_nuevo", label: "Ocio: importe mensual desde esa edad (€)", type: "number" },
    ],
  },
  {
    titulo: "Ahorro e inflación",
    campos: [
      { name: "dinero_disponible_inicio", label: "Dinero disponible al inicio (€)", type: "number" },
      { name: "rentabilidad_anual", label: "Rentabilidad anual del dinero (%)", type: "percent" },
      { name: "inflacion_anual", label: "Inflación anual de los gastos (%)", type: "percent" },
      { name: "margen_aviso", label: "Margen de aviso sobre lo previsto (%)", type: "percent" },
    ],
  },
  {
    titulo: "Escenario de gasto",
    campos: [
      {
        name: "modo_gasto",
        label: "Cómo calcular el gasto",
        type: "select",
        opciones: [
          { value: "categorias", label: "Por categorías (mi plan real)" },
          { value: "fijo_4500", label: "Gasto fijo 4.500 €/mes" },
          { value: "fijo_5000", label: "Gasto fijo 5.000 €/mes" },
          { value: "fijo_a_medida", label: "Gasto fijo a medida" },
        ],
      },
      { name: "gasto_fijo_a_medida_importe", label: "Gasto fijo a medida: importe (€)", type: "number" },
      { name: "gasto_fijo_a_medida_desde", label: "Gasto fijo a medida: empieza en", type: "date" },
      { name: "gasto_fijo_a_medida_subida_anual", label: "Gasto fijo a medida: subida anual (%)", type: "percent" },
    ],
  },
];
