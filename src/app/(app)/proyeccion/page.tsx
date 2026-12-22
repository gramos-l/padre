import { createClient } from "@/lib/supabase/server";
import { calcularProyeccion } from "@/lib/finance/proyeccion";
import { calcularEdad } from "@/lib/finance/months";
import type { Categoria, ParametrosProyeccion } from "@/lib/finance/types";
import { ProyeccionChart } from "./ProyeccionChart";

function formatearEuros(valor: number): string {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(valor);
}

const HORIZONTE_SIN_FECHA_NACIMIENTO_MESES = 480; // 40 años, como el Excel

export default async function ProyeccionPage() {
  const supabase = await createClient();

  const [{ data: params }, { data: categorias }, { data: cobrosExtra }] = await Promise.all([
    supabase.from("financial_params").select("*").single(),
    supabase
      .from("categories")
      .select("id, nombre, grupo, importe_base, periodicidad, edad_fin, orden, parent_id")
      .order("orden"),
    supabase.from("extra_income").select("importe, impuestos, mes"),
  ]);

  if (!params) {
    return (
      <main className="flex-1 px-5 pt-10 pb-28 max-w-device mx-auto w-full screen-fade-in">
        <h1 className="text-[1.75rem] font-bold text-label mb-1">Proyección</h1>
        <p className="text-label-2">No se han podido cargar los parámetros del plan.</p>
      </main>
    );
  }

  const parametros = params as ParametrosProyeccion;

  let mesesTotales = HORIZONTE_SIN_FECHA_NACIMIENTO_MESES;
  if (parametros.fecha_nacimiento) {
    const [anioInicio, mesInicio] = parametros.mes_inicio_simulacion.slice(0, 7).split("-").map(Number);
    const edadInicio = calcularEdad(parametros.fecha_nacimiento, anioInicio, mesInicio);
    mesesTotales = Math.max(1, (parametros.simular_hasta_edad - edadInicio) * 12);
  }

  const filas = calcularProyeccion(
    parametros,
    (categorias as Categoria[] | null) ?? [],
    mesesTotales,
    cobrosExtra ?? [],
  );

  const datosGrafico = filas
    .filter((f) => f.month === 1 || f.mes === 0)
    .map((f) => ({ year: f.year, dineroDisponible: f.dineroDisponible }));

  const indiceJubilacion = filas.findIndex((f) => f.jubilado);
  const tramoHastaJubilacion = indiceJubilacion === -1 ? filas : filas.slice(0, indiceJubilacion + 1);
  const minimoHastaJubilacion = Math.min(...tramoHastaJubilacion.map((f) => f.dineroDisponible));
  const dineroAlJubilarte = indiceJubilacion === -1 ? null : filas[indiceJubilacion].dineroDisponible;
  const mesAgotado = filas.find((f) => f.agotado) ?? null;

  return (
    <main className="flex-1 px-5 pt-10 pb-28 max-w-device mx-auto w-full screen-fade-in">
      <h1 className="text-[1.75rem] font-bold text-label mb-1">Proyección</h1>
      <p className="text-label-2 text-[0.9375rem] mb-6">Dinero disponible a lo largo del tiempo</p>

      <div className="card mb-6">
        <ProyeccionChart datos={datosGrafico} />
      </div>

      <div className="list">
        <div className="list-row">
          <p>Al inicio</p>
          <span className="font-medium">{formatearEuros(parametros.dinero_disponible_inicio)}</span>
        </div>
        <div className="list-row">
          <p>Mínimo hasta la jubilación</p>
          <span className="font-medium">{formatearEuros(minimoHastaJubilacion)}</span>
        </div>
        <div className="list-row">
          <p>Al jubilarte</p>
          <span className="font-medium">{dineroAlJubilarte === null ? "—" : formatearEuros(dineroAlJubilarte)}</span>
        </div>
        <div className="list-row">
          <p>El dinero se agota</p>
          <span className="font-medium" style={{ color: mesAgotado ? "var(--red)" : "var(--green)" }}>
            {mesAgotado ? `${mesAgotado.month}/${mesAgotado.year}` : "No se agota"}
          </span>
        </div>
      </div>
    </main>
  );
}
