"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

const CIERRE_MS = 240;
/** Fracción de la altura de la sheet que hay que arrastrar para que se cierre sola. */
const UMBRAL_CIERRE = 0.25;

/**
 * Sheet modal al estilo iOS: aparece deslizando desde abajo y se puede
 * cerrar arrastrando la barrita (grabber) hacia abajo, además de por el
 * botón Cancelar o tocando el fondo (sheets.md › Mobile).
 */
export function Sheet({
  open,
  onClose,
  children,
  maxHeight = false,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  maxHeight?: boolean;
}) {
  const [montado, setMontado] = useState(open);
  const [cerrando, setCerrando] = useState(false);
  const [arrastreY, setArrastreY] = useState(0);
  const arrastrando = useRef(false);
  const inicioY = useRef(0);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setMontado(true);
      setCerrando(false);
      setArrastreY(0);
    } else if (montado) {
      setCerrando(true);
      const t = setTimeout(() => {
        setMontado(false);
        setCerrando(false);
      }, CIERRE_MS);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!montado) return null;

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    arrastrando.current = true;
    inicioY.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!arrastrando.current) return;
    const delta = e.clientY - inicioY.current;
    setArrastreY(Math.max(0, delta));
  }

  function soltar() {
    if (!arrastrando.current) return;
    arrastrando.current = false;
    const altura = sheetRef.current?.offsetHeight ?? 400;
    if (arrastreY > altura * UMBRAL_CIERRE) {
      onClose();
    } else {
      setArrastreY(0);
    }
  }

  return (
    <div
      className="sheet-backdrop fixed inset-0 z-30 flex flex-col justify-end bg-black/30"
      style={cerrando ? { animation: "backdrop-fade-in 0.2s ease-in reverse both" } : undefined}
      onClick={onClose}
    >
      <div
        ref={sheetRef}
        className={`sheet${maxHeight ? " max-h-[85vh] overflow-y-auto" : ""}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: arrastreY ? `translateY(${arrastreY}px)` : undefined,
          transition: arrastrando.current ? "none" : "transform 0.3s var(--ease-sheet)",
          animation: cerrando ? "sheet-slide-up 0.24s ease-in reverse both" : undefined,
        }}
      >
        <div
          className="sheet-grabber-area"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={soltar}
          onPointerCancel={soltar}
        >
          <div className="sheet-grabber" />
        </div>
        {children}
      </div>
    </div>
  );
}
