"use client";

import { useMemo, useState } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { aplicarReglas, parseFecha, parseImporte } from "@/lib/finance/import";
import { importarMovimientos } from "./actions";

type CategoriaOpcion = { id: string; nombre: string };
type Regla = { patron: string; categoria_id: string };

type Tabla = { headers: string[]; filas: string[][] };

type MovimientoRevision = {
  fecha: string;
  concepto: string;
  importe: number;
  categoriaId: string;
  eraSinClasificar: boolean;
  crearRegla: boolean;
  patronRegla: string;
};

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
  const [colConcepto, setColConcepto] = useState(1);
  const [colImporte, setColImporte] = useState(2);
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
      let filas: string[][];
      if (esCsv) {
        const texto = await file.text();
        const resultadoCsv = Papa.parse<string[]>(texto, { skipEmptyLines: true });
        filas = resultadoCsv.data;
      } else {
        const buffer = await file.arrayBuffer();
        const libro = XLSX.read(buffer, { type: "array" });
        const hoja = libro.Sheets[libro.SheetNames[0]];
        filas = XLSX.utils.sheet_to_json<string[]>(hoja, { header: 1, blankrows: false, raw: false });
      }

      if (filas.length < 2) {
        setError("El archivo no tiene filas de datos (solo cabecera, o está vacío).");
        return;
      }

      setTabla({ headers: filas[0], filas: filas.slice(1) });
      setColFecha(0);
      setColConcepto(Math.min(1, filas[0].length - 1));
      setColImporte(Math.min(2, filas[0].length - 1));
      setPaso("mapeo");
    } catch {
      setError("No se ha podido leer el archivo. Comprueba que es un CSV o Excel válido.");
    }
  }

  function confirmarMapeo() {
    if (!tabla) return;
    let omitidas = 0;
    const procesados: MovimientoRevision[] = [];

    for (const fila of tabla.filas) {
      const fecha = parseFecha(fila[colFecha] ?? "");
      const importe = parseImporte(fila[colImporte] ?? "");
      const concepto = (fila[colConcepto] ?? "").trim();
      if (!fecha || importe === null || !concepto) {
        omitidas += 1;
        continue;
      }

      const categoriaDetectada = aplicarReglas(concepto, reglas);
      // El banco usa negativo para gasto y positivo para ingreso; nosotros
      // guardamos lo contrario (positivo = gasto) para que un ingreso reste
      // directamente del gasto de la categoría a la que se asigne.
      procesados.push({
        fecha,
        concepto,
        importe: -importe,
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
      <div className="card flex flex-col gap-3">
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
        <label className="flex flex-col gap-1">
          <span className="text-label-2 text-[0.8125rem]">Concepto</span>
          <select className="field" value={colConcepto} onChange={(e) => setColConcepto(Number(e.target.value))}>
            {tabla.headers.map((h, i) => (
              <option key={i} value={i}>
                {h || `Columna ${i + 1}`}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-label-2 text-[0.8125rem]">Importe</span>
          <select className="field" value={colImporte} onChange={(e) => setColImporte(Number(e.target.value))}>
            {tabla.headers.map((h, i) => (
              <option key={i} value={i}>
                {h || `Columna ${i + 1}`}
              </option>
            ))}
          </select>
        </label>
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
