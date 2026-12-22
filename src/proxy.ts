import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Aplica a todas las rutas salvo archivos estáticos y de Next.js internos,
     * para no interceptar imágenes, CSS, el manifest de la PWA, etc.
     *
     * `api/keep-alive` también queda fuera: la ejecución programada no lleva
     * sesión, así que el proxy la redirigiría a /login y nunca llegaría a
     * consultar la base de datos — el cron parecería funcionar (respuesta
     * 200) sin evitar la pausa. Se excluye solo esa ruta, y no todo /api,
     * para que cualquier ruta futura siga protegida por defecto; esa ruta
     * comprueba su propia autorización con CRON_SECRET.
     */
    "/((?!_next/static|_next/image|favicon.ico|apple-icon.png|manifest.webmanifest|icons/|api/keep-alive|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)",
  ],
};
