"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type MovimientoImportado = {
  fecha: string;
  importe: number;
  concepto: string;
  categoria_id: string;
};

export type NuevaRegla = { patron: string; categoria_id: string };

export type ImportarMovimientosInput = {
  nombreArchivo: string;
  movimientos: MovimientoImportado[];
  nuevasReglas: NuevaRegla[];
};

export type ImportarMovimientosResultado = { error: string | null; insertados?: number };

export async function importarMovimientos(
  input: ImportarMovimientosInput,
): Promise<ImportarMovimientosResultado> {
  if (input.movimientos.length === 0) return { error: "No hay movimientos que importar." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión caducada, vuelve a iniciar sesión." };

  const { data: batch, error: errorBatch } = await supabase
    .from("import_batches")
    .insert({ user_id: user.id, nombre_archivo: input.nombreArchivo, filas: input.movimientos.length })
    .select("id")
    .single();

  if (errorBatch || !batch) return { error: errorBatch?.message ?? "No se pudo crear el lote de importación." };

  const { error: errorTransacciones } = await supabase.from("transactions").insert(
    input.movimientos.map((m) => ({
      user_id: user.id,
      fecha: m.fecha,
      importe: m.importe,
      concepto: m.concepto,
      categoria_id: m.categoria_id,
      origen: "importado" as const,
      import_batch_id: batch.id,
    })),
  );

  if (errorTransacciones) return { error: errorTransacciones.message };

  if (input.nuevasReglas.length > 0) {
    const { error: errorReglas } = await supabase.from("category_rules").insert(
      input.nuevasReglas.map((r) => ({
        user_id: user.id,
        categoria_id: r.categoria_id,
        patron: r.patron,
      })),
    );
    // Las reglas son una comodidad; si fallan no queremos perder los movimientos ya importados.
    if (errorReglas) {
      revalidatePath("/gastos");
      revalidatePath("/");
      return { error: `Movimientos importados, pero no se pudieron guardar las reglas: ${errorReglas.message}` };
    }
  }

  revalidatePath("/gastos");
  revalidatePath("/");
  return { error: null, insertados: input.movimientos.length };
}
