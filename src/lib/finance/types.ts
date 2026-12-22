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
