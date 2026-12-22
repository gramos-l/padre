"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// Nombre de columna -> cómo interpretar el valor de FormData. Solo estos
// campos pueden actualizarse desde este formulario (evita que alguien
// cuele una columna arbitraria).
const CAMPOS: Record<string, "texto" | "numero" | "fecha"> = {
  fecha_nacimiento: "fecha",
  fecha_jubilacion: "fecha",
  simular_hasta_edad: "numero",
  mes_inicio_simulacion: "fecha",

  ingreso_transicion_importe: "numero",
  ingreso_transicion_ultimo_mes: "fecha",
  pension_neta_mensual: "numero",
  pension_revalorizacion_anual: "numero",
  indemnizacion_neta: "numero",
  indemnizacion_mes: "fecha",
  indemnizacion_impuestos: "numero",
  plan_ahorro_bbva_importe: "numero",
  plan_ahorro_bbva_impuestos: "numero",

  hipoteca_capital_pendiente: "numero",
  hipoteca_tipo_fijo: "numero",
  hipoteca_tipo_fijo_hasta: "fecha",
  hipoteca_tipo_variable: "numero",
  hipoteca_cancelar_en: "fecha",
  hipoteca_comision_cancelacion: "numero",

  coche_moto_baja_desde_edad: "numero",
  coche_moto_reduccion: "numero",
  ocio_cambia_desde_edad: "numero",
  ocio_importe_nuevo: "numero",

  dinero_disponible_inicio: "numero",
  rentabilidad_anual: "numero",
  inflacion_anual: "numero",
  margen_aviso: "numero",

  modo_gasto: "texto",
  gasto_fijo_a_medida_importe: "numero",
  gasto_fijo_a_medida_desde: "fecha",
  gasto_fijo_a_medida_subida_anual: "numero",
};

export type ActualizarParamsState = { error: string | null };

export async function actualizarParams(
  _prevState: ActualizarParamsState,
  formData: FormData,
): Promise<ActualizarParamsState> {
  const cambios: Record<string, string | number | null> = {};

  for (const [campo, tipo] of Object.entries(CAMPOS)) {
    if (!formData.has(campo)) continue;
    const bruto = String(formData.get(campo) ?? "").trim();

    if (tipo === "numero") {
      if (bruto === "") {
        cambios[campo] = null;
        continue;
      }
      const valor = Number(bruto);
      if (!Number.isFinite(valor)) return { error: `El valor de "${campo}" no es un número válido.` };
      cambios[campo] = valor;
    } else {
      cambios[campo] = bruto === "" ? null : bruto;
    }
  }

  if (Object.keys(cambios).length === 0) return { error: null };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión caducada, vuelve a iniciar sesión." };

  const { error } = await supabase.from("financial_params").update(cambios).eq("user_id", user.id);
  if (error) return { error: error.message };

  revalidatePath("/ajustes");
  revalidatePath("/");
  revalidatePath("/proyeccion");
  return { error: null };
}
