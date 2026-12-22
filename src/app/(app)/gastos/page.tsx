import { createClient } from "@/lib/supabase/server";
import { rangoMes } from "@/lib/finance/months";
import { MonthPicker } from "@/components/MonthPicker";
import { AddExpenseSheet } from "./AddExpenseSheet";
import { GastosList } from "./GastosList";

export default async function GastosPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const supabase = await createClient();
  const { mes } = await searchParams;
  const { inicio, inicioSiguiente, mesISO } = rangoMes(mes);

  const [{ data: categorias }, { data: movimientos }] = await Promise.all([
    supabase.from("categories").select("id, nombre").order("orden"),
    supabase
      .from("transactions")
      .select("id, fecha, importe, concepto, categoria_id, categories(nombre)")
      .gte("fecha", inicio)
      .lt("fecha", inicioSiguiente)
      .order("fecha", { ascending: false }),
  ]);

  const filas = (movimientos ?? []).map((m) => ({
    id: m.id,
    fecha: m.fecha,
    importe: Number(m.importe),
    concepto: m.concepto ?? "",
    categoriaId: m.categoria_id ?? "",
    categoriaNombre: (m.categories as unknown as { nombre: string } | null)?.nombre ?? "Sin categoría",
  }));

  return (
    <main className="flex-1 px-5 pt-10 pb-28 max-w-device mx-auto w-full screen-fade-in">
      <h1 className="text-[1.75rem] font-bold text-label mb-1">Gastos</h1>

      <MonthPicker mesISO={mesISO} basePath="/gastos" />

      <GastosList movimientos={filas} categorias={categorias ?? []} />

      <AddExpenseSheet categorias={categorias ?? []} />
    </main>
  );
}
