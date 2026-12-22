"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { CategoriaGrupo } from "@/lib/finance/types";

export type CrearCategoriaState = { error: string | null };

const GRUPOS_VALIDOS: CategoriaGrupo[] = ["hipoteca", "fijo", "coche_moto", "ocio_variable", "ingreso"];

export async function crearCategoria(
  _prevState: CrearCategoriaState,
  formData: FormData,
): Promise<CrearCategoriaState> {
  const nombre = String(formData.get("nombre") ?? "").trim();
  const grupo = String(formData.get("grupo") ?? "");
  const periodicidad = String(formData.get("periodicidad") ?? "mes");
  const importeBase = Number(formData.get("importe_base") ?? 0);
  const edadFinRaw = String(formData.get("edad_fin") ?? "").trim();

  if (!nombre) return { error: "Ponle un nombre a la categoría." };
  if (!GRUPOS_VALIDOS.includes(grupo as CategoriaGrupo)) return { error: "Elige un grupo válido." };
  if (!Number.isFinite(importeBase) || importeBase < 0) return { error: "El importe base no es válido." };

  const edadFin = edadFinRaw === "" ? null : Number(edadFinRaw);
  if (edadFin !== null && (!Number.isFinite(edadFin) || edadFin < 0)) {
    return { error: "La edad de fin no es válida." };
  }

  const parentIdRaw = String(formData.get("parent_id") ?? "").trim();
  const parentId = parentIdRaw === "" ? null : parentIdRaw;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión caducada, vuelve a iniciar sesión." };

  const { count } = await supabase
    .from("categories")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  const { error } = await supabase.from("categories").insert({
    user_id: user.id,
    nombre,
    grupo,
    periodicidad,
    importe_base: importeBase,
    edad_fin: edadFin,
    orden: (count ?? 0) + 1,
    parent_id: parentId,
  });

  if (error) return { error: error.message };

  revalidatePath("/ajustes");
  revalidatePath("/");
  revalidatePath("/gastos");
  // La proyección también depende de las categorías (cuota de hipoteca y
  // gasto por categorías), así que hay que invalidarla o quedaría cacheada
  // con la lista antigua.
  revalidatePath("/proyeccion");
  return { error: null };
}
