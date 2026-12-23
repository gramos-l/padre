import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

/**
 * Mantiene vivo el proyecto de Supabase.
 *
 * El plan gratuito pausa un proyecto que pasa 7 días sin recibir **peticiones
 * a la base de datos** (abrir el panel de Supabase no cuenta). Esta ruta hace
 * una consulta mínima para reiniciar ese contador, y la dispara Vercel una
 * vez al día (ver `vercel.json`). Al ser diaria, harían falta 7 fallos
 * seguidos para que el proyecto llegase a pausarse.
 *
 * No basta con devolver 200: la consulta tiene que llegar de verdad a
 * Postgres, así que se cuenta el número de filas en lugar de responder sin
 * tocar la base de datos.
 */
export async function GET(request: Request) {
  // Vercel manda este encabezado en cada ejecución programada. Sin la
  // comprobación, cualquiera podría invocar la ruta desde fuera.
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    // No hay sesión de usuario: esto no lee datos de nadie. Con RLS la
    // consulta devuelve cero filas, pero se ejecuta contra Postgres igual,
    // que es lo único que hace falta para que cuente como actividad.
    { cookies: { getAll: () => [], setAll: () => {} } },
  );

  // `heartbeat` es una tabla sin datos personales creada solo para esto
  // (migración 0010), para no tener que abrir ninguna tabla real al rol
  // anónimo. La función deja además la marca de tiempo (migración 0011).
  const { data: marca, error: errorRpc } = await supabase.rpc("registrar_latido");

  if (!errorRpc) {
    return NextResponse.json({ ok: true, ultimaEjecucion: marca });
  }

  // Si la función todavía no existe, no se da el cron por fallido: lo que
  // evita la pausa es tocar la base de datos, y eso se consigue igual con una
  // consulta simple. Así aplicar la migración puede esperar sin que mientras
  // tanto el cron falle cada día.
  const { error: errorConsulta } = await supabase.from("heartbeat").select("id").limit(1);

  if (errorConsulta) {
    // 500 para que el fallo se vea en el historial de ejecuciones en vez de
    // pasar desapercibido y descubrirlo con el proyecto ya pausado.
    return NextResponse.json(
      { ok: false, code: errorConsulta.code, error: errorConsulta.message, hint: errorConsulta.hint },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    ultimaEjecucion: null,
    aviso: `sin marca de tiempo: ${errorRpc.message}`,
  });
}
