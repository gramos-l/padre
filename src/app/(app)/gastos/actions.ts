"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type CrearGastoState = { error: string | null };

export async function crearGasto(_prevState: CrearGastoState, formData: FormData): Promise<CrearGastoState> {
  const fecha = String(formData.get("fecha") ?? "");
  const importe = Number(formData.get("importe"));
  const categoriaId = String(formData.get("categoria_id") ?? "");
  const concepto = String(formData.get("concepto") ?? "");

  if (!fecha || !Number.isFinite(importe) || importe <= 0 || !categoriaId) {
    return { error: "Revisa la fecha, el importe y la categoría." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión caducada, vuelve a iniciar sesión." };

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    fecha,
    importe,
    categoria_id: categoriaId,
    concepto,
    origen: "manual",
  });

  if (error) return { error: error.message };

  revalidatePath("/gastos");
  revalidatePath("/");
  return { error: null };
}

export type ActualizarGastoState = { error: string | null };

export async function actualizarGasto(
  _prevState: ActualizarGastoState,
  formData: FormData,
): Promise<ActualizarGastoState> {
  const id = String(formData.get("id") ?? "");
  const fecha = String(formData.get("fecha") ?? "");
  const importe = Number(formData.get("importe"));
  const categoriaId = String(formData.get("categoria_id") ?? "");
  const concepto = String(formData.get("concepto") ?? "");

  // A diferencia de crear un gasto a mano, aquí sí se permite un importe
  // negativo: puede ser un movimiento importado que es en realidad un
  // ingreso o una devolución.
  if (!id || !fecha || !Number.isFinite(importe) || importe === 0 || !categoriaId) {
    return { error: "Revisa la fecha, el importe y la categoría." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión caducada, vuelve a iniciar sesión." };

  const { error } = await supabase
    .from("transactions")
    .update({ fecha, importe, categoria_id: categoriaId, concepto })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/gastos");
  revalidatePath("/");
  return { error: null };
}
