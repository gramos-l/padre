import { createClient } from "@/lib/supabase/server";
import { rangoMes } from "@/lib/finance/months";
import { MonthPicker } from "@/components/MonthPicker";
import { AddExpenseSheet } from "./AddExpenseSheet";

function formatearEuros(valor: number): string {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(valor);
}

function formatearFecha(fechaISO: string): string {
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short" }).format(new Date(fechaISO));
}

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
      .select("id, fecha, importe, concepto, categories(nombre)")
      .gte("fecha", inicio)
      .lt("fecha", inicioSiguiente)
      .order("fecha", { ascending: false }),
  ]);

  return (
    <main className="flex-1 px-5 pt-10 pb-28 max-w-sm mx-auto w-full">
      <h1 className="text-[1.75rem] font-bold text-label mb-1">Gastos</h1>

      <MonthPicker mesISO={mesISO} basePath="/gastos" />

      <div className="list">
        {(movimientos ?? []).map((m) => (
          <div className="list-row" key={m.id}>
            <div>
              <p>{(m.categories as unknown as { nombre: string } | null)?.nombre ?? "Sin categoría"}</p>
              <p className="text-label-2 text-[0.8125rem]">
                {formatearFecha(m.fecha)}
                {m.concepto ? ` · ${m.concepto}` : ""}
              </p>
            </div>
            <span className="font-medium">{formatearEuros(Number(m.importe))}</span>
          </div>
        ))}
        {(movimientos ?? []).length === 0 && (
          <div className="list-row">
            <p className="text-label-2">No hay movimientos en este mes.</p>
          </div>
        )}
      </div>

      <AddExpenseSheet categorias={categorias ?? []} />
    </main>
  );
}
