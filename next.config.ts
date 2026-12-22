import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Ya usamos CLAUDE.md para instrucciones de agentes; no generar AGENTS.md.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // Guarda en el cliente la última versión de cada pantalla durante 30s:
    // volver a una pestaña ya visitada es instantáneo, sin ida y vuelta al
    // servidor. Por defecto es 0 (nunca se reutiliza), que es lo que hacía
    // que cada cambio de pestaña volviese a consultar Supabase.
    //
    // Es seguro porque todas las acciones que escriben llaman a
    // revalidatePath, y eso purga lo cacheado: tras añadir o editar algo no
    // puede quedarse una cifra antigua en pantalla.
    staleTimes: {
      dynamic: 30,
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
