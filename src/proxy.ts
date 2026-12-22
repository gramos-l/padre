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
     */
    "/((?!_next/static|_next/image|favicon.ico|apple-icon.png|manifest.webmanifest|icons/|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)",
  ],
};
