import { createClient } from "@/lib/supabase/server";
import { signOut } from "../actions";

export default async function AjustesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="flex-1 px-5 pt-10 pb-28 max-w-sm mx-auto w-full">
      <h1 className="text-[1.75rem] font-bold text-label mb-1">Ajustes</h1>
      <p className="text-label-2 text-[0.9375rem] mb-8">{user?.email}</p>

      <p className="list-section-header">Datos del plan</p>
      <div className="list mb-6">
        <div className="list-row">
          <p className="text-label-2">
            Ingresos, hipoteca, ahorro e inflación — todavía no está construido.
          </p>
        </div>
      </div>

      <form action={signOut}>
        <button type="submit" className="btn btn--tinted btn--block">
          Cerrar sesión
        </button>
      </form>
    </main>
  );
}
