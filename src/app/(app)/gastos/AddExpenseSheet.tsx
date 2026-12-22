"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { crearGasto, type CrearGastoState } from "./actions";

type CategoriaOpcion = { id: string; nombre: string };

const initialState: CrearGastoState = { error: null };

function hoyISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function AddExpenseSheet({ categorias }: { categorias: CategoriaOpcion[] }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(crearGasto, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (pending) submittedRef.current = true;
    if (!pending && submittedRef.current && state.error === null) {
      submittedRef.current = false;
      formRef.current?.reset();
      setOpen(false);
    }
  }, [pending, state]);

  return (
    <>
      <button
        type="button"
        className="btn btn--prominent fixed right-5 z-10"
        style={{ bottom: "calc(env(safe-area-inset-bottom) + 76px)" }}
        onClick={() => setOpen(true)}
      >
        + Gasto
      </button>

      {open && (
        <div className="sheet-backdrop fixed inset-0 z-30 flex flex-col justify-end bg-black/30" onClick={() => setOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-grabber" />
            <div className="flex justify-between items-center mb-4">
              <button type="button" className="btn btn--plain" onClick={() => setOpen(false)}>
                Cancelar
              </button>
              <p className="font-semibold">Añadir gasto</p>
              <button type="submit" form="form-nuevo-gasto" className="btn btn--plain" disabled={pending}>
                Guardar
              </button>
            </div>

            <form id="form-nuevo-gasto" ref={formRef} action={formAction} className="flex flex-col gap-3">
              <input className="field" type="date" name="fecha" defaultValue={hoyISO()} required />
              <input
                className="field"
                type="number"
                name="importe"
                placeholder="Importe (€)"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                required
              />
              <select className="field" name="categoria_id" required defaultValue="">
                <option value="" disabled>
                  Categoría
                </option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
              <input className="field" type="text" name="concepto" placeholder="Nota (opcional)" />

              {state.error && (
                <p role="alert" className="text-[0.875rem] text-red">
                  {state.error}
                </p>
              )}
            </form>
          </div>
        </div>
      )}
    </>
  );
}
