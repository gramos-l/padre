"use client";

import { useMemo, useState } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { aplicarReglas, extraerFechaDeOperacion, limpiarConcepto, parseFecha, parseImporte } from "@/lib/finance/import";
import { importarMovimientos } from "./actions";

type CategoriaOpcion = { id: string; nombre: string };
type Regla = { patron: string; categoria_id: string };

type Tabla = { headers: string[]; filas: string[][] };
type ModoImporte = "signado" | "dos_columnas";

type MovimientoRevision = {
  fecha: string;
  concepto: string;
  importe: number;
  categoriaId: string;
  eraSinClasificar: boolean;
  crearRegla: boolean;
  patronRegla: string;
};

function primeraCoincidencia(headers: string[], patron: RegExp, excluir: RegExp | null = null): number | null {
  for (let i = 0; i < headers.length; i++) {
    if (patron.test(headers[i]) && (!excluir || !excluir.test(headers[i]))) return i;
  }
  return null;
}

function todasLasCoincidencias(headers: string[], patron: RegExp): number[] {
  return headers.map((h, i) => (patron.test(h) ? i : -1)).filter((i) => i !== -1);
}

export function ImportFlow({
  categorias,
  reglas,
  categoriaSinClasificarId,
}: {
  categorias: CategoriaOpcion[];
  reglas: Regla[];
  categoriaSinClasificarId: string;
}) {
  const [paso, setPaso] = useState<"archivo" | "mapeo" | "revision" | "listo">("archivo");
  const [nombreArchivo, setNombreArchivo] = useState("");
  const [tabla, setTabla] = useState<Tabla | null>(null);

  const [colFecha, setColFecha] = useState(0);
  const [colsConcepto, setColsConcepto] = useState<number[]>([]);
  const [modoImporte, setModoImporte] = useState<ModoImporte>("signado");
  const [colImporte, setColImporte] = useState(0);
  const [colIngreso, setColIngreso] = useState(0);
  const [colGasto, setColGasto] = useState(0);
  const [limpiarActivo, setLimpiarActivo] = useState(true);

  const [movimientos, setMovimientos] = useState<MovimientoRevision[]>([]);
  const [filasOmitidas, setFilasOmitidas] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);

  const categoriasPorId = useMemo(() => new Map(categorias.map((c) => [c.id, c.nombre])), [categorias]);

  async function manejarArchivo(file: File) {
    setError(null);
    setNombreArchivo(file.name);
    const esCsv = file.name.toLowerCase().endsWith(".csv");

    try {
      let todasLasFilas: string[][];
      if (esCsv) {
        const texto = await file.text();
        todasLasFilas = Papa.parse<string[]>(texto, { skipEmptyLines: true }).data;
      } else {
        const buffer = await file.arrayBuffer();
        const libro = XLSX.read(buffer, { type: "array" });
        const hoja = libro.Sheets[libro.SheetNames[0]];
        todasLasFilas = XLSX.utils.sheet_to_json<string[]>(hoja, { header: 1, blankrows: false, raw: false });
      }

      // Algunos bancos meten una fila en blanco (u otra cosa) antes de la
      // cabecera real; nos quedamos con la primera fila que tenga contenido.
      const inicio = todasLasFilas.findIndex((fila) => fila.some((celda) => (celda ?? "").trim() !== ""));
      if (inicio === -1 || todasLasFilas.length - inicio < 2) {
        setError("El archivo no tiene filas de datos (solo cabecera, o está vacío).");
        return;
      }

      const headers = todasLasFilas[inicio];
      const filas = todasLasFilas.slice(inicio + 1);

      const guessIngreso = primeraCoincidencia(headers, /ingreso|haber|abono/i);
      const guessGasto = primeraCoincidencia(headers, /gasto|debe|cargo/i);
      const guessImporte = primeraCoincidencia(headers, /importe|amount/i);
      const guessFecha =
        primeraCoincidencia(headers, /fecha.*operaci|^f\.?\s*operaci|date/i) ??
        primeraCoincidencia(headers, /fecha|^f\.?\s*valor/i) ??
        0;
      const guessConcepto = todasLasCoincidencias(headers, /concepto|descrip|detalle/i);

      setTabla({ headers, filas });
      setColFecha(guessFecha);
      setColsConcepto(guessConcepto.length > 0 ? guessConcepto : [Math.min(1, headers.length - 1)]);

      if (guessIngreso !== null && guessGasto !== null) {
        setModoImporte("dos_columnas");
        setColIngreso(guessIngreso);
        setColGasto(guessGasto);
      } else {
        setModoImporte("signado");
        setColImporte(guessImporte ?? Math.min(2, headers.length - 1));
      }

      setPaso("mapeo");
    } catch {
      setError("No se ha podido leer el archivo. Comprueba que es un CSV o Excel válido.");
    }
  }

  function toggleColumnaConcepto(indice: number) {
    setColsConcepto((prev) => (prev.includes(indice) ? prev.filter((i) => i !== indice) : [...prev, indice].sort()));
  }

  function construirConcepto(fila: string[]): string {
    const bruto = colsConcepto
      .map((i) => fila[i] ?? "")
      .filter((v) => v.trim() !== "")
      .join(" ");
    return limpiarActivo ? limpiarConcepto(bruto) : bruto.trim();
  }

  /** Gasto en positivo (nuestro convenio) o null si la fila no es un movimiento real. */
  function importeDeFila(fila: string[]): number | null {
    if (modoImporte === "signado") {
      const importe = parseImporte(fila[colImporte] ?? "");
      return importe === null ? null : -importe;
    }
    const gasto = parseImporte(fila[colGasto] ?? "");
    if (gasto !== null && gasto !== 0) return Math.abs(gasto);
    const ingreso = parseImporte(fila[colIngreso] ?? "");
    if (ingreso !== null && ingreso !== 0) return -Math.abs(ingreso);
    return null;
  }

  function confirmarMapeo() {
    if (!tabla) return;
    let omitidas = 0;
    const procesados: MovimientoRevision[] = [];

    for (const fila of tabla.filas) {
      const importe = importeDeFila(fila);
      const concepto = construirConcepto(fila);
      // Algunos bancos agrupan los cargos de tarjeta por fecha de cobro y
      // esconden la fecha real de la compra dentro del concepto; si está,
      // es más fiable que la columna de fecha.
      const fechaEscondida = colsConcepto.map((i) => extraerFechaDeOperacion(fila[i] ?? "")).find((f) => f !== null);
      const fecha = fechaEscondida ?? parseFecha(fila[colFecha] ?? "");
      if (!fecha || importe === null || !concepto) {
        omitidas += 1;
        continue;
      }

      const categoriaDetectada = aplicarReglas(concepto, reglas);
      procesados.push({
        fecha,
        concepto,
        importe,
        categoriaId: categoriaDetectada ?? categoriaSinClasificarId,
        eraSinClasificar: categoriaDetectada === null,
        crearRegla: false,
        patronRegla: concepto,
      });
    }

    setFilasOmitidas(omitidas);
    setMovimientos(procesados);
    setPaso("revision");
  }

  function actualizarMovimiento(indice: number, cambios: Partial<MovimientoRevision>) {
    setMovimientos((prev) => prev.map((m, i) => (i === indice ? { ...m, ...cambios } : m)));
  }

  async function enviar() {
    setEnviando(true);
    setError(null);

    const nuevasReglas = movimientos
      .filter((m) => m.crearRegla && m.patronRegla.trim() !== "")
      .map((m) => ({ patron: m.patronRegla.trim(), categoria_id: m.categoriaId }));

    const resultadoImport = await importarMovimientos({
      nombreArchivo,
      movimientos: movimientos.map(({ fecha, importe, concepto, categoriaId }) => ({
        fecha,
        importe,
        concepto,
        categoria_id: categoriaId,
      })),
      nuevasReglas,
    });

    setEnviando(false);
    if (resultadoImport.error) {
      setError(resultadoImport.error);
      return;
    }
    setResultado(`Se han importado ${resultadoImport.insertados} movimientos.`);
    setPaso("listo");
  }

  const sinClasificarCount = movimientos.filter((m) => m.categoriaId === categoriaSinClasificarId).length;

  if (paso === "archivo") {
    return (
      <div className="card">
        <p className="mb-3">Sube el extracto de tu banco en CSV o Excel.</p>
        <input
          type="file"
          accept=".csv,.xlsx,.xls"
          className="field"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) manejarArchivo(file);
          }}
        />
        {error && <p className="text-red text-[0.875rem] mt-3">{error}</p>}
      </div>
    );
  }

  if (paso === "mapeo" && tabla) {
    return (
      <div className="card flex flex-col gap-4">
        <p className="font-semibold">¿Qué columna es cada cosa?</p>

        <label className="flex flex-col gap-1">
          <span className="text-label-2 text-[0.8125rem]">Fecha</span>
          <select className="field" value={colFecha} onChange={(e) => setColFecha(Number(e.target.value))}>
            {tabla.headers.map((h, i) => (
              <option key={i} value={i}>
                {h || `Columna ${i + 1}`}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-1">
          <span className="text-label-2 text-[0.8125rem]">
            Concepto (marca todas las columnas que tengan texto útil; se juntan)
          </span>
          <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
            {tabla.headers.map((h, i) => (
              <label key={i} className="flex items-center gap-2 text-[0.875rem]">
                <input type="checkbox" checked={colsConcepto.includes(i)} onChange={() => toggleColumnaConcepto(i)} />
                {h || `Columna ${i + 1}`}
              </label>
            ))}
          </div>
          <label className="flex items-center gap-2 text-[0.8125rem] text-label-2 mt-1">
            <input type="checkbox" checked={limpiarActivo} onChange={(e) => setLimpiarActivo(e.target.checked)} />
            Limpiar texto automáticamente (quitar fechas repetidas y espacios de más)
          </label>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-label-2 text-[0.8125rem]">Importe</span>
          <div className="segmented self-start">
            <button type="button" aria-pressed={modoImporte === "signado"} onClick={() => setModoImporte("signado")}>
              Una columna
            </button>
            <button
              type="button"
              aria-pressed={modoImporte === "dos_columnas"}
              onClick={() => setModoImporte("dos_columnas")}
            >
              Ingreso / Gasto
            </button>
          </div>

          {modoImporte === "signado" ? (
            <select className="field" value={colImporte} onChange={(e) => setColImporte(Number(e.target.value))}>
              {tabla.headers.map((h, i) => (
                <option key={i} value={i}>
                  {h || `Columna ${i + 1}`}
                </option>
              ))}
            </select>
          ) : (
            <div className="flex flex-col gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-label-3 text-[0.75rem]">Columna de ingreso</span>
                <select className="field" value={colIngreso} onChange={(e) => setColIngreso(Number(e.target.value))}>
                  {tabla.headers.map((h, i) => (
                    <option key={i} value={i}>
                      {h || `Columna ${i + 1}`}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-label-3 text-[0.75rem]">Columna de gasto</span>
                <select className="field" value={colGasto} onChange={(e) => setColGasto(Number(e.target.value))}>
                  {tabla.headers.map((h, i) => (
                    <option key={i} value={i}>
                      {h || `Columna ${i + 1}`}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </div>

        <button type="button" className="btn btn--prominent btn--block mt-2" onClick={confirmarMapeo}>
          Continuar
        </button>
      </div>
    );
  }

  if (paso === "revision") {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-label-2 text-[0.875rem]">
          {movimientos.length} movimientos reconocidos
          {filasOmitidas > 0 && ` (${filasOmitidas} filas omitidas por formato)`}. {sinClasificarCount} sin
          clasificar.
        </p>

        <div className="list">
          {movimientos.map((m, i) => (
            <div className="list-row flex-col items-stretch gap-2" key={i}>
              <div className="flex justify-between">
                <p>{m.concepto}</p>
                <span className="font-medium" style={{ color: m.importe < 0 ? "var(--green)" : undefined }}>
                  {new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", signDisplay: "always" }).format(
                    -m.importe,
                  )}
                </span>
              </div>
              <p className="text-label-2 text-[0.75rem]">
                {m.fecha}
                {m.importe < 0 && " · ingreso, resta del gasto de la categoría"}
              </p>
              <select
                className="field"
                value={m.categoriaId}
                onChange={(e) => actualizarMovimiento(i, { categoriaId: e.target.value })}
              >
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
              {m.categoriaId !== categoriaSinClasificarId && (
                <label className="flex items-center gap-2 text-[0.8125rem] text-label-2">
                  <input
                    type="checkbox"
                    checked={m.crearRegla}
                    onChange={(e) => actualizarMovimiento(i, { crearRegla: e.target.checked })}
                  />
                  Recordar &ldquo;{m.patronRegla}&rdquo; → {categoriasPorId.get(m.categoriaId)} la próxima vez
                </label>
              )}
            </div>
          ))}
        </div>

        {error && <p className="text-red text-[0.875rem]">{error}</p>}

        <button type="button" className="btn btn--prominent btn--block" onClick={enviar} disabled={enviando}>
          {enviando ? "Importando…" : `Importar ${movimientos.length} movimientos`}
        </button>
      </div>
    );
  }

  return (
    <div className="card">
      <p>{resultado}</p>
      <button type="button" className="btn btn--tinted mt-3" onClick={() => setPaso("archivo")}>
        Importar otro archivo
      </button>
    </div>
  );
}
