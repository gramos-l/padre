import { createClient } from "@/lib/supabase/server";
import { calcularPresupuestoCategoria } from "@/lib/finance/presupuesto";
import { calcularEstado, ESTADO_LABEL } from "@/lib/finance/estado";
import type { Categoria } from "@/lib/finance/types";

function formatearEuros(valor: number): string {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(valor);
}

export default async function ResumenPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  const inicioMes = `${year}-${String(month).padStart(2, "0")}-01`;
  const inicioMesSiguiente = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, "0")}-01`;

  const [{ data: params }, { data: categorias }, { data: transacciones }] = await Promise.all([
    supabase.from("financial_params").select("fecha_nacimiento, mes_inicio_simulacion, inflacion_anual, margen_aviso").single(),
    supabase
      .from("categories")
      .select("id, nombre, grupo, importe_base, periodicidad, edad_fin, orden")
      .neq("grupo", "sin_clasificar")
      .order("orden"),
    supabase.from("transactions").select("categoria_id, importe").gte("fecha", inicioMes).lt("fecha", inicioMesSiguiente),
  ]);

  const gastadoPorCategoria = new Map<string, number>();
  for (const t of transacciones ?? []) {
    if (!t.categoria_id) continue;
    gastadoPorCategoria.set(t.categoria_id, (gastadoPorCategoria.get(t.categoria_id) ?? 0) + Number(t.importe));
  }

  const margenAviso = params?.margen_aviso ?? 0.1;
  const filas = ((categorias as Categoria[] | null) ?? []).map((categoria) => {
    const previsto = params
      ? calcularPresupuestoCategoria(categoria, params, year, month)
      : 0;
    const gastado = gastadoPorCategoria.get(categoria.id) ?? 0;
    const estado = calcularEstado(gastado, previsto, margenAviso);
    return { categoria, previsto, gastado, estado };
  });

  const totalPrevisto = filas.reduce((acc, f) => acc + f.previsto, 0);
  const totalGastado = filas.reduce((acc, f) => acc + f.gastado, 0);

  return (
    <main className="flex-1 px-5 pt-10 pb-28 max-w-sm mx-auto w-full">
      <h1 className="text-[1.75rem] font-bold text-label mb-1">Resumen</h1>
      <p className="text-label-2 text-[0.9375rem] mb-6">{user?.email}</p>

      <div className="card flex justify-between mb-6">
        <div>
          <p className="text-label-2 text-[0.75rem] uppercase">Previsto este mes</p>
          <p className="text-[1.25rem] font-semibold">{formatearEuros(totalPrevisto)}</p>
        </div>
        <div className="text-right">
          <p className="text-label-2 text-[0.75rem] uppercase">Gastado</p>
          <p className="text-[1.25rem] font-semibold">{formatearEuros(totalGastado)}</p>
        </div>
      </div>

      <p className="list-section-header">Categorías</p>
      <div className="list">
        {filas.map(({ categoria, previsto, gastado, estado }) => (
          <div className="list-row" key={categoria.id}>
            <div>
              <p>{categoria.nombre}</p>
              <p className="text-label-2 text-[0.8125rem]">
                {formatearEuros(gastado)} de {formatearEuros(previsto)}
              </p>
            </div>
            <span
              className="text-[0.75rem] font-medium"
              style={{
                color:
                  estado === "dentro" ? "var(--green)" : estado === "aviso" ? "var(--orange)" : "var(--red)",
              }}
            >
              {ESTADO_LABEL[estado]}
            </span>
          </div>
        ))}
        {filas.length === 0 && (
          <div className="list-row">
            <p className="text-label-2">No hay categorías todavía.</p>
          </div>
        )}
      </div>
    </main>
  );
}
