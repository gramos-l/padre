import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gestión presupuestaria",
    short_name: "Presupuesto",
    description: "Presupuesto, gastos y proyección financiera personal",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000013",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
