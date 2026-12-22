import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="flex-1 flex flex-col px-5 py-10 max-w-sm mx-auto w-full">
      <h1 className="text-[1.75rem] font-bold text-label mb-1">Resumen</h1>
      <p className="text-label-2 text-[0.9375rem] mb-8">Sesión iniciada como {user?.email}.</p>
      <p className="text-label-2 text-[0.9375rem]">
        Aquí irá el presupuesto del mes por categoría (siguiente fase).
      </p>
      <form action={signOut} className="mt-8">
        <button type="submit" className="btn btn--tinted">
          Cerrar sesión
        </button>
      </form>
    </main>
  );
}
