"use client";

import { useRouter } from "next/navigation";

function sumarMes(mesISO: string, delta: number): string {
  const [year, month] = mesISO.split("-").map(Number);
  const fecha = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${fecha.getUTCFullYear()}-${String(fecha.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function MonthPicker({ mesISO, basePath }: { mesISO: string; basePath: string }) {
  const router = useRouter();

  function irA(nuevoMes: string) {
    router.push(`${basePath}?mes=${nuevoMes}`);
  }

  return (
    <div className="flex items-center justify-between mb-6">
      <button type="button" className="btn btn--plain" aria-label="Mes anterior" onClick={() => irA(sumarMes(mesISO, -1))}>
        ‹
      </button>
      <input
        type="month"
        className="field text-center"
        style={{ maxWidth: 160 }}
        value={mesISO}
        onChange={(e) => e.target.value && irA(e.target.value)}
      />
      <button type="button" className="btn btn--plain" aria-label="Mes siguiente" onClick={() => irA(sumarMes(mesISO, 1))}>
        ›
      </button>
    </div>
  );
}
