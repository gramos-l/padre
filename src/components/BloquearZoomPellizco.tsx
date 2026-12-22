"use client";

import { useEffect } from "react";

/**
 * Evita que la app se amplíe al pellizcar, para que se sienta como una app y
 * no como una página web.
 *
 * Hace falta JavaScript porque iOS dejó de respetar `user-scalable=no` y
 * `maximum-scale` en iOS 10: el meta viewport por sí solo no bloquea el
 * pellizco en el iPhone. Los eventos `gesture*` son propios de WebKit y son
 * exactamente el pellizco/rotación, así que cancelarlos no interfiere con el
 * desplazamiento normal ni con el de dos dedos.
 *
 * El doble toque para ampliar ya lo cubre `touch-action: manipulation` en CSS.
 */
export function BloquearZoomPellizco() {
  useEffect(() => {
    const prevenir = (e: Event) => e.preventDefault();

    document.addEventListener("gesturestart", prevenir, { passive: false });
    document.addEventListener("gesturechange", prevenir, { passive: false });
    document.addEventListener("gestureend", prevenir, { passive: false });

    return () => {
      document.removeEventListener("gesturestart", prevenir);
      document.removeEventListener("gesturechange", prevenir);
      document.removeEventListener("gestureend", prevenir);
    };
  }, []);

  return null;
}
