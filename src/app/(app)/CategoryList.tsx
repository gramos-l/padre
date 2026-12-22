"use client";

import { useState } from "react";
import { ESTADO_LABEL, type EstadoCategoria } from "@/lib/finance/estado";

export type FilaCategoria = {
  id: string;
  nombre: string;
  previsto: number;
  gastado: number;
  estado: EstadoCategoria;
};

export type FilaConHijas = FilaCategoria & { hijas: FilaCategoria[] };

function formatearEuros(valor: number): string {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(valor);
}

function colorEstado(estado: EstadoCategoria): string {
  return estado === "dentro" ? "var(--green)" : estado === "aviso" ? "var(--orange)" : "var(--red)";
}

function Fila({ fila, indentado, chevron }: { fila: FilaCategoria; indentado?: boolean; chevron?: "up" | "down" }) {
  return (
    <div className="flex-1 flex items-center justify-between gap-3">
      <div className={indentado ? "pl-4" : undefined}>
        <p className="flex items-center gap-1">
          {fila.nombre}
          {chevron && <span className="chevron text-label-3">{chevron === "down" ? "⌄" : "⌃"}</span>}
        </p>
        <p className="text-label-2 text-[0.8125rem]">
          {formatearEuros(fila.gastado)} de {formatearEuros(fila.previsto)}
        </p>
      </div>
      <span className="text-[0.75rem] font-medium" style={{ color: colorEstado(fila.estado) }}>
        {ESTADO_LABEL[fila.estado]}
      </span>
    </div>
  );
}

export function CategoryList({ filas }: { filas: FilaConHijas[] }) {
  const [abiertas, setAbiertas] = useState<Set<string>>(new Set());

  function toggle(id: string) {
    setAbiertas((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="list">
      {filas.map((fila) => {
        const tieneHijas = fila.hijas.length > 0;
        const abierta = abiertas.has(fila.id);
        return (
          <div key={fila.id}>
            {tieneHijas ? (
              <button type="button" className="list-row" onClick={() => toggle(fila.id)} aria-expanded={abierta}>
                <Fila fila={fila} chevron={abierta ? "up" : "down"} />
              </button>
            ) : (
              <div className="list-row">
                <Fila fila={fila} />
              </div>
            )}
            {tieneHijas &&
              abierta &&
              fila.hijas.map((hija) => (
                <div className="list-row" key={hija.id}>
                  <Fila fila={hija} indentado />
                </div>
              ))}
          </div>
        );
      })}
      {filas.length === 0 && (
        <div className="list-row">
          <p className="text-label-2">No hay categorías todavía.</p>
        </div>
      )}
    </div>
  );
}
