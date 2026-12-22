"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { actualizarParams, type ActualizarParamsState } from "./paramsActions";

export type CampoSpec = {
  name: string;
  label: string;
  type: "date" | "number" | "percent" | "select";
  placeholder?: string;
  opciones?: { value: string; label: string }[];
};

const initialState: ActualizarParamsState = { error: null };

function valorInicialCampo(campo: CampoSpec, valores: Record<string, string | number | null>): string {
  const valor = valores[campo.name];
  if (valor === null || valor === undefined) return "";
  if (campo.type === "percent") return String(Number(valor) * 100);
  return String(valor);
}

export function ParamsSheet({
  titulo,
  campos,
  valores,
}: {
  titulo: string;
  campos: CampoSpec[];
  valores: Record<string, string | number | null>;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(actualizarParams, initialState);
  const submittedRef = useRef(false);

  // Los campos en % se muestran como "7" pero se guardan como fracción
  // (0.07); se gestionan aparte del resto del formulario para esa conversión.
  const [porcentajes, setPorcentajes] = useState<Record<string, string>>(() =>
    Object.fromEntries(campos.filter((c) => c.type === "percent").map((c) => [c.name, valorInicialCampo(c, valores)])),
  );

  useEffect(() => {
    if (pending) submittedRef.current = true;
    if (!pending && submittedRef.current && state.error === null) {
      submittedRef.current = false;
      setOpen(false);
    }
  }, [pending, state]);

  return (
    <>
      <button type="button" className="list-row" onClick={() => setOpen(true)}>
        <p>{titulo}</p>
        <span className="chevron text-label-3">›</span>
      </button>

      {open && (
        <div className="sheet-backdrop fixed inset-0 z-30 flex flex-col justify-end bg-black/30" onClick={() => setOpen(false)}>
          <div className="sheet max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-grabber" />
            <div className="flex justify-between items-center mb-4">
              <button type="button" className="btn btn--plain" onClick={() => setOpen(false)}>
                Cancelar
              </button>
              <p className="font-semibold">{titulo}</p>
              <button type="submit" form={`form-params-${titulo}`} className="btn btn--plain" disabled={pending}>
                Guardar
              </button>
            </div>

            <form id={`form-params-${titulo}`} action={formAction} className="flex flex-col gap-3">
              {campos.map((campo) => (
                <label key={campo.name} className="flex flex-col gap-1">
                  <span className="text-label-2 text-[0.8125rem]">{campo.label}</span>
                  {campo.type === "select" ? (
                    <select className="field" name={campo.name} defaultValue={valorInicialCampo(campo, valores)}>
                      {campo.opciones?.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  ) : campo.type === "percent" ? (
                    <>
                      <input
                        className="field"
                        type="number"
                        step="0.01"
                        placeholder={campo.placeholder}
                        value={porcentajes[campo.name] ?? ""}
                        onChange={(e) => setPorcentajes((prev) => ({ ...prev, [campo.name]: e.target.value }))}
                      />
                      <input
                        type="hidden"
                        name={campo.name}
                        value={
                          porcentajes[campo.name] === "" || porcentajes[campo.name] === undefined
                            ? ""
                            : String(Number(porcentajes[campo.name]) / 100)
                        }
                      />
                    </>
                  ) : (
                    <input
                      className="field"
                      type={campo.type}
                      name={campo.name}
                      placeholder={campo.placeholder}
                      defaultValue={valorInicialCampo(campo, valores)}
                    />
                  )}
                </label>
              ))}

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
