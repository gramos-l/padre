import { createClient } from "@/lib/supabase/server";
import { signOut } from "../actions";
import { agruparPorPadre, type Categoria } from "@/lib/finance/types";
import { AddCategorySheet } from "./AddCategorySheet";
import { ParamsSheet } from "./ParamsSheet";
import { SECCIONES } from "./paramFields";

export default async function AjustesPage() {
  const supabase = await createClient();
  const [
    {
      data: { user },
    },
    { data: categorias },
    { data: params },
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("categories")
      .select("id, nombre, grupo, importe_base, periodicidad, edad_fin, orden, parent_id")
      .neq("grupo", "sin_clasificar")
      .order("orden"),
    supabase.from("financial_params").select("*").single(),
  ]);

  const arbol = agruparPorPadre((categorias as Categoria[] | null) ?? []);
  const valoresParams = (params as Record<string, string | number | null>) ?? {};

  return (
    <main className="flex-1 px-5 pt-10 pb-28 max-w-sm mx-auto w-full">
      <h1 className="text-[1.75rem] font-bold text-label mb-1">Ajustes</h1>
      <p className="text-label-2 text-[0.9375rem] mb-8">{user?.email}</p>

      <p className="list-section-header">Datos del plan</p>
      <div className="list mb-6">
        {SECCIONES.map((seccion) => (
          <ParamsSheet
            key={seccion.titulo}
            titulo={seccion.titulo}
            campos={seccion.campos}
            valores={valoresParams}
            trigger={(abrir) => (
              <button type="button" className="list-row" onClick={abrir}>
                <p>{seccion.titulo}</p>
                <span className="chevron text-label-3">›</span>
              </button>
            )}
          />
        ))}
      </div>

      <p className="list-section-header">Categorías</p>
      <div className="list mb-4">
        {arbol.map((padre) => (
          <div key={padre.id}>
            <div className="list-row">
              <p>{padre.nombre}</p>
            </div>
            {padre.hijas.map((hija) => (
              <div className="list-row" key={hija.id}>
                <p className="pl-4 text-label-2">{hija.nombre}</p>
              </div>
            ))}
          </div>
        ))}
        {arbol.length === 0 && (
          <div className="list-row">
            <p className="text-label-2">No hay categorías todavía.</p>
          </div>
        )}
      </div>

      <AddCategorySheet categoriasMadre={arbol.map((c) => ({ id: c.id, nombre: c.nombre }))} />

      <form action={signOut}>
        <button type="submit" className="btn btn--tinted btn--block">
          Cerrar sesión
        </button>
      </form>
    </main>
  );
}
