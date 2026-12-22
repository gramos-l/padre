export type CategoriaGrupo =
  | "hipoteca"
  | "fijo"
  | "coche_moto"
  | "ocio_variable"
  | "ingreso"
  | "sin_clasificar";

export type Categoria = {
  id: string;
  nombre: string;
  grupo: CategoriaGrupo;
  importe_base: number;
  periodicidad: "mes" | "año";
  edad_fin: number | null;
  orden: number;
  parent_id: string | null;
};

export type CategoriaConHijas = Categoria & { hijas: Categoria[] };

/** Agrupa categorías planas en padres de nivel superior con sus subcategorías. */
export function agruparPorPadre(categorias: Categoria[]): CategoriaConHijas[] {
  const porId = new Map(categorias.map((c) => [c.id, c]));
  const padres = categorias.filter((c) => !c.parent_id || !porId.has(c.parent_id));
  return padres.map((padre) => ({
    ...padre,
    hijas: categorias.filter((c) => c.parent_id === padre.id),
  }));
}

/** Subconjunto de financial_params que necesita el cálculo de presupuesto mensual. */
export type ParametrosPresupuesto = {
  fecha_nacimiento: string | null;
  mes_inicio_simulacion: string;
  inflacion_anual: number;
};

export type ModoGasto = "categorias" | "fijo_4500" | "fijo_5000" | "fijo_a_medida";

/** financial_params completos, lo que necesita el motor de proyección a largo plazo. */
export type ParametrosProyeccion = ParametrosPresupuesto & {
  fecha_jubilacion: string | null;
  simular_hasta_edad: number;

  ingreso_transicion_importe: number;
  ingreso_transicion_ultimo_mes: string | null;
  pension_neta_mensual: number;
  pension_revalorizacion_anual: number;
  indemnizacion_neta: number;
  indemnizacion_mes: string | null;
  indemnizacion_impuestos: number;
  plan_ahorro_bbva_importe: number;
  plan_ahorro_bbva_impuestos: number;

  hipoteca_capital_pendiente: number;
  hipoteca_tipo_fijo: number;
  hipoteca_tipo_fijo_hasta: string | null;
  hipoteca_tipo_variable: number;
  hipoteca_cancelar_en: string | null;
  hipoteca_comision_cancelacion: number;

  coche_moto_baja_desde_edad: number | null;
  coche_moto_reduccion: number | null;
  ocio_cambia_desde_edad: number | null;
  ocio_importe_nuevo: number | null;

  dinero_disponible_inicio: number;
  rentabilidad_anual: number;
  margen_aviso: number;

  modo_gasto: ModoGasto;
  gasto_fijo_a_medida_importe: number | null;
  gasto_fijo_a_medida_desde: string | null;
  gasto_fijo_a_medida_subida_anual: number;
};

export type CobroExtra = { importe: number; impuestos: number; mes: string };

export type MesProyeccion = {
  mes: number;
  year: number;
  month: number;
  edad: number | null;
  jubilado: boolean;
  ingresos: number;
  gasto: number;
  cuotaHipoteca: number;
  capitalPendiente: number;
  rentabilidad: number;
  dineroDisponible: number;
  agotado: boolean;
};
