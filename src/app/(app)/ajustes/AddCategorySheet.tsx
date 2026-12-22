"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { crearCategoria, type CrearCategoriaState } from "./actions";

const GRUPOS: { value: string; label: string }[] = [
  { value: "fijo", label: "Fijo" },
  { value: "hipoteca", label: "Hipoteca" },
  { value: "coche_moto", label: "Coche y moto" },
  { value: "ocio_variable", label: "Ocio / variable" },
  { value: "ingreso", label: "Ingreso" },
];

const initialState: CrearCategoriaState = { error: null };

type CategoriaOpcion = { id: string; nombre: string };

export function AddCategorySheet({ categoriasMadre }: { categoriasMadre: CategoriaOpcion[] }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(crearCategoria, initialState);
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
      <button type="button" className="btn btn--tinted btn--block mb-6" onClick={() => setOpen(true)}>
        + Nueva categoría
      </button>

      {open && (
        <div className="sheet-backdrop fixed inset-0 z-30 flex flex-col justify-end bg-black/30" onClick={() => setOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-grabber" />
            <div className="flex justify-between items-center mb-4">
              <button type="button" className="btn btn--plain" onClick={() => setOpen(false)}>
                Cancelar
              </button>
              <p className="font-semibold">Nueva categoría</p>
              <button type="submit" form="form-nueva-categoria" className="btn btn--plain" disabled={pending}>
                Guardar
              </button>
            </div>

            <form id="form-nueva-categoria" ref={formRef} action={formAction} className="flex flex-col gap-3">
              <input className="field" type="text" name="nombre" placeholder="Nombre" required />
              <select className="field" name="grupo" required defaultValue="fijo">
                {GRUPOS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
              <select className="field" name="periodicidad" defaultValue="mes">
                <option value="mes">Mensual</option>
                <option value="año">Anual</option>
              </select>
              <input
                className="field"
                type="number"
                name="importe_base"
                placeholder="Importe base (€)"
                inputMode="decimal"
                step="0.01"
                min="0"
                defaultValue="0"
              />
              <input
                className="field"
                type="number"
                name="edad_fin"
                placeholder="Edad de fin (opcional)"
                inputMode="numeric"
                min="0"
              />
              <select className="field" name="parent_id" defaultValue="">
                <option value="">Sin categoría madre</option>
                {categoriasMadre.map((c) => (
                  <option key={c.id} value={c.id}>
                    Dentro de: {c.nombre}
                  </option>
                ))}
              </select>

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
