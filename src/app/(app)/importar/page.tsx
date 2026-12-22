import { createClient } from "@/lib/supabase/server";
import { ImportFlow } from "./ImportFlow";

export default async function ImportarPage() {
  const supabase = await createClient();

  const [{ data: categorias }, { data: reglas }] = await Promise.all([
    supabase.from("categories").select("id, nombre, grupo").order("orden"),
    supabase.from("category_rules").select("patron, categoria_id").order("prioridad"),
  ]);

  const sinClasificar = (categorias ?? []).find((c) => c.grupo === "sin_clasificar");

  if (!sinClasificar) {
    return (
      <main className="flex-1 px-5 pt-10 pb-28 max-w-device mx-auto w-full screen-fade-in">
        <h1 className="text-[1.75rem] font-bold text-label mb-1">Importar</h1>
        <p className="text-label-2">
          Falta la categoría &ldquo;Sin clasificar&rdquo;. Revisa la migración de categorías.
        </p>
      </main>
    );
  }

  return (
    <main className="flex-1 px-5 pt-10 pb-28 max-w-device mx-auto w-full screen-fade-in">
      <h1 className="text-[1.75rem] font-bold text-label mb-1">Importar</h1>
      <p className="text-label-2 text-[0.9375rem] mb-6">Extracto bancario (CSV o Excel)</p>

      <ImportFlow
        categorias={(categorias ?? []).map((c) => ({ id: c.id, nombre: c.nombre }))}
        reglas={reglas ?? []}
        categoriaSinClasificarId={sinClasificar.id}
      />
    </main>
  );
}
