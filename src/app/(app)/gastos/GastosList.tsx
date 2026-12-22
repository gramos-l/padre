"use client";

import { useState } from "react";
import { EditExpenseSheet, type MovimientoEditable } from "./EditExpenseSheet";

type CategoriaOpcion = { id: string; nombre: string };
type MovimientoFila = MovimientoEditable & { categoriaNombre: string };

function formatearEuros(valor: number): string {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(valor);
}

function formatearFecha(fechaISO: string): string {
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short" }).format(new Date(fechaISO));
}

export function GastosList({ movimientos, categorias }: { movimientos: MovimientoFila[]; categorias: CategoriaOpcion[] }) {
  const [movimiento, setMovimiento] = useState<MovimientoFila | null>(null);
  const [abierto, setAbierto] = useState(false);

  function abrir(m: MovimientoFila) {
    setMovimiento(m);
    setAbierto(true);
  }

  return (
    <>
      <div className="list">
        {movimientos.map((m) => (
          <button type="button" className="list-row" key={m.id} onClick={() => abrir(m)}>
            <div>
              <p>{m.categoriaNombre}</p>
              <p className="text-label-2 text-[0.8125rem]">
                {formatearFecha(m.fecha)}
                {m.concepto ? ` · ${m.concepto}` : ""}
              </p>
            </div>
            <span className="font-medium" style={{ color: m.importe < 0 ? "var(--green)" : undefined }}>
              {formatearEuros(Math.abs(m.importe))}
            </span>
          </button>
        ))}
        {movimientos.length === 0 && (
          <div className="list-row">
            <p className="text-label-2">No hay movimientos en este mes.</p>
          </div>
        )}
      </div>

      {movimiento && (
        <EditExpenseSheet movimiento={movimiento} categorias={categorias} open={abierto} onClose={() => setAbierto(false)} />
      )}
    </>
  );
}
