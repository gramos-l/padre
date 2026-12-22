import { createClient } from "@/lib/supabase/server";
import { calcularPresupuestoCategoria } from "@/lib/finance/presupuesto";
import { calcularEstado } from "@/lib/finance/estado";
import { rangoMes } from "@/lib/finance/months";
import { agruparPorPadre, type Categoria } from "@/lib/finance/types";
import { CategoryList, type FilaCategoria, type FilaConHijas } from "./CategoryList";
import { MonthPicker } from "@/components/MonthPicker";
import Link from "next/link";

function formatearEuros(valor: number): string {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(valor);
}

export default async function ResumenPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const supabase = await createClient();
  const { mes } = await searchParams;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { year, month, inicio: inicioMes, inicioSiguiente: inicioMesSiguiente, mesISO } = rangoMes(mes);

  const [{ data: params }, { data: categorias }, { data: transacciones }] = await Promise.all([
    supabase.from("financial_params").select("fecha_nacimiento, mes_inicio_simulacion, inflacion_anual, margen_aviso").single(),
    supabase
      .from("categories")
      .select("id, nombre, grupo, importe_base, periodicidad, edad_fin, orden, parent_id")
      .order("orden"),
    supabase.from("transactions").select("categoria_id, importe").gte("fecha", inicioMes).lt("fecha", inicioMesSiguiente),
  ]);

  const gastadoPorCategoria = new Map<string, number>();
  for (const t of transacciones ?? []) {
    if (!t.categoria_id) continue;
    gastadoPorCategoria.set(t.categoria_id, (gastadoPorCategoria.get(t.categoria_id) ?? 0) + Number(t.importe));
  }

  const todasLasCategorias = (categorias as Categoria[] | null) ?? [];
  const sinClasificar = todasLasCategorias.find((c) => c.grupo === "sin_clasificar");
  const sinClasificarTotal = sinClasificar ? gastadoPorCategoria.get(sinClasificar.id) ?? 0 : 0;
  const categoriasPresupuestadas = todasLasCategorias.filter((c) => c.grupo !== "sin_clasificar");

  const margenAviso = params?.margen_aviso ?? 0.1;

  function calcularFila(categoria: Categoria): FilaCategoria {
    const previsto = params ? calcularPresupuestoCategoria(categoria, params, year, month) : 0;
    // Positivo = gasto neto; si hay ingresos/devoluciones en la categoría,
    // ya vienen restados (se guardan en negativo).
    const gastado = gastadoPorCategoria.get(categoria.id) ?? 0;
    return { id: categoria.id, nombre: categoria.nombre, previsto, gastado, estado: calcularEstado(gastado, previsto, margenAviso) };
  }

  const arbol = agruparPorPadre(categoriasPresupuestadas);
  const filas: FilaConHijas[] = arbol.map((padre) => {
    const propia = calcularFila(padre);
    const hijas = padre.hijas.map(calcularFila);
    const previstoTotal = propia.previsto + hijas.reduce((acc, h) => acc + h.previsto, 0);
    const gastadoTotal = propia.gastado + hijas.reduce((acc, h) => acc + h.gastado, 0);
    return {
      ...propia,
      previsto: previstoTotal,
      gastado: gastadoTotal,
      estado: calcularEstado(gastadoTotal, previstoTotal, margenAviso),
      hijas,
    };
  });

  const totalPrevisto = filas.reduce((acc, f) => acc + f.previsto, 0);
  const totalGastado = filas.reduce((acc, f) => acc + f.gastado, 0);

  return (
    <main className="flex-1 px-5 pt-10 pb-28 max-w-device mx-auto w-full screen-fade-in">
      <h1 className="text-[1.75rem] font-bold text-label mb-1">Resumen</h1>
      <p className="text-label-2 text-[0.9375rem] mb-6">{user?.email}</p>

      <MonthPicker mesISO={mesISO} basePath="/" />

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

      {sinClasificarTotal !== 0 && (
        <Link href={`/gastos?mes=${mesISO}`} className="list-row card mb-6" style={{ borderLeft: "3px solid var(--orange)" }}>
          <div>
            <p>Sin clasificar</p>
            <p className="text-label-2 text-[0.8125rem]">Toca para asignarles una categoría</p>
          </div>
          <span className="font-medium" style={{ color: "var(--orange)" }}>
            {formatearEuros(sinClasificarTotal)}
          </span>
        </Link>
      )}

      <p className="list-section-header">Categorías</p>
      <CategoryList filas={filas} />
    </main>
  );
}
