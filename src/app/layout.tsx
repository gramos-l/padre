import type { Metadata, Viewport } from "next";
import { BloquearZoomPellizco } from "@/components/BloquearZoomPellizco";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gestión presupuestaria",
  description: "Presupuesto, gastos y proyección financiera personal",
  appleWebApp: {
    capable: true,
    title: "Presupuesto",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Que no se pueda ampliar con los dedos: la app debe comportarse como una
  // app, no como una página web. Ojo: iOS ignora esto desde iOS 10 (lo dejó
  // de respetar por accesibilidad), así que en el iPhone el bloqueo real lo
  // hace <BloquearZoomPellizco />; esto cubre Android y el escritorio.
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">
        <BloquearZoomPellizco />
        {children}
      </body>
    </html>
  );
}
