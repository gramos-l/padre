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
};

/** Subconjunto de financial_params que necesita el cálculo de presupuesto mensual. */
export type ParametrosPresupuesto = {
  fecha_nacimiento: string | null;
  mes_inicio_simulacion: string;
  inflacion_anual: number;
};
