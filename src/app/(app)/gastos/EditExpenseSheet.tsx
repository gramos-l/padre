"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { actualizarGasto, type ActualizarGastoState } from "./actions";

type CategoriaOpcion = { id: string; nombre: string };
export type MovimientoEditable = {
  id: string;
  fecha: string;
  importe: number;
  concepto: string;
  categoriaId: string;
};

const initialState: ActualizarGastoState = { error: null };

function formatearEuros(valor: number): string {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(valor);
}

export function EditExpenseSheet({
  movimiento,
  categorias,
  onClose,
}: {
  movimiento: MovimientoEditable;
  categorias: CategoriaOpcion[];
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(actualizarGasto, initialState);
  const submittedRef = useRef(false);
  const [importeAbs, setImporteAbs] = useState(Math.abs(movimiento.importe).toString());
  const [esIngreso, setEsIngreso] = useState(movimiento.importe < 0);

  useEffect(() => {
    if (pending) submittedRef.current = true;
    if (!pending && submittedRef.current && state.error === null) {
      submittedRef.current = false;
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, state]);

  return (
    <div className="sheet-backdrop fixed inset-0 z-30 flex flex-col justify-end bg-black/30" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grabber" />
        <div className="flex justify-between items-center mb-4">
          <button type="button" className="btn btn--plain" onClick={onClose}>
            Cancelar
          </button>
          <p className="font-semibold">Editar movimiento</p>
          <button type="submit" form="form-editar-gasto" className="btn btn--plain" disabled={pending}>
            Guardar
          </button>
        </div>

        <form id="form-editar-gasto" action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="id" value={movimiento.id} />
          <input type="hidden" name="importe" value={esIngreso ? -Number(importeAbs || 0) : Number(importeAbs || 0)} />

          <div className="segmented self-start">
            <button type="button" aria-pressed={!esIngreso} onClick={() => setEsIngreso(false)}>
              Gasto
            </button>
            <button type="button" aria-pressed={esIngreso} onClick={() => setEsIngreso(true)}>
              Ingreso / devolución
            </button>
          </div>

          <input className="field" type="date" name="fecha" defaultValue={movimiento.fecha} required />
          <input
            className="field"
            type="number"
            placeholder="Importe (€)"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            value={importeAbs}
            onChange={(e) => setImporteAbs(e.target.value)}
            required
          />
          <select className="field" name="categoria_id" required defaultValue={movimiento.categoriaId}>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
          <input className="field" type="text" name="concepto" defaultValue={movimiento.concepto} placeholder="Nota" />

          <p className="text-label-2 text-[0.8125rem]">
            Se guardará como {esIngreso ? "ingreso" : "gasto"}: {formatearEuros(Number(importeAbs || 0))}
          </p>

          {state.error && (
            <p role="alert" className="text-[0.875rem] text-red">
              {state.error}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
