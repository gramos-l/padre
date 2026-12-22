"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

const TABS = [
  { href: "/", label: "Resumen", icon: IconResumen },
  { href: "/gastos", label: "Gastos", icon: IconGastos },
  { href: "/importar", label: "Importar", icon: IconImportar },
  { href: "/proyeccion", label: "Proyección", icon: IconProyeccion },
  { href: "/ajustes", label: "Ajustes", icon: IconAjustes },
] as const;

/**
 * Contenido de una pestaña. `useLinkStatus` solo funciona dentro de un
 * <Link>, por eso vive aquí y avisa al padre de si su navegación está en
 * curso, en vez de que el padre lo consulte.
 */
function TabContent({
  index,
  label,
  Icon,
  onPendingChange,
}: {
  index: number;
  label: string;
  Icon: () => ReactNode;
  onPendingChange: (index: number, pending: boolean) => void;
}) {
  const { pending } = useLinkStatus();

  useEffect(() => {
    onPendingChange(index, pending);
  }, [pending, index, onPendingChange]);

  return (
    <>
      <Icon />
      <span>{label}</span>
      {pending && <span className="tab-pending" aria-hidden="true" />}
    </>
  );
}

export function TabBar() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [indicador, setIndicador] = useState<{ left: number; width: number } | null>(null);
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);

  const activeIndex = TABS.findIndex((tab) => (tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href)));

  // La pastilla se mueve en cuanto se toca, sin esperar al servidor: es el
  // acuse de recibo inmediato del toque. La pantalla anterior sigue visible
  // mientras tanto, así que no hay ningún salto de brillo.
  const indiceMostrado = pendingIndex ?? activeIndex;

  const onPendingChange = useCallback((index: number, pending: boolean) => {
    setPendingIndex((prev) => (pending ? index : prev === index ? null : prev));
  }, []);

  useEffect(() => {
    setPendingIndex(null);
  }, [pathname]);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const el = tabRefs.current[indiceMostrado];
    if (!nav || !el) return;
    const navRect = nav.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    setIndicador({ left: elRect.left - navRect.left, width: elRect.width });
  }, [indiceMostrado]);

  return (
    <nav className="tabbar" aria-label="Navegación principal" ref={navRef}>
      {indicador && (
        <div
          className="tab-indicator"
          aria-hidden="true"
          style={{ transform: `translateX(${indicador.left}px)`, width: indicador.width }}
        />
      )}
      {TABS.map((tab, i) => (
        <Link
          key={tab.href}
          href={tab.href}
          ref={(el) => {
            tabRefs.current[i] = el;
          }}
          // Trae la pantalla entera por adelantado, con sus datos. Sin esto
          // solo se adelantaba el esqueleto de carga y la primera visita a
          // cada pestaña seguía esperando a Supabase. El coste se paga al
          // abrir la app, no en cada toque: la tab bar vive en el layout, así
          // que no se vuelve a lanzar en cada navegación.
          prefetch={true}
          className={`tab${i === indiceMostrado ? " tab--seleccionada" : ""}`}
          aria-current={i === activeIndex ? "page" : undefined}
        >
          <TabContent index={i} label={tab.label} Icon={tab.icon} onPendingChange={onPendingChange} />
        </Link>
      ))}
    </nav>
  );
}

function iconProps() {
  return { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
}

function IconResumen(): ReactNode {
  return (
    <svg {...iconProps()} aria-hidden="true">
      <path d="M4 12.5 12 5l8 7.5" />
      <path d="M6 11v8h12v-8" />
    </svg>
  );
}

function IconGastos(): ReactNode {
  return (
    <svg {...iconProps()} aria-hidden="true">
      <rect x="5" y="4" width="14" height="16" rx="2" />
      <path d="M8 9h8M8 13h8M8 17h5" />
    </svg>
  );
}

function IconImportar(): ReactNode {
  return (
    <svg {...iconProps()} aria-hidden="true">
      <path d="M12 4v10" />
      <path d="M8 10l4 4 4-4" />
      <path d="M5 17v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2" />
    </svg>
  );
}

function IconProyeccion(): ReactNode {
  return (
    <svg {...iconProps()} aria-hidden="true">
      <path d="M4 18V7" />
      <path d="M4 18h16" />
      <path d="M7 14l4-5 3 3 5-6" />
    </svg>
  );
}

function IconAjustes(): ReactNode {
  return (
    <svg {...iconProps()} aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 13.5a7.97 7.97 0 0 0 0-3l1.9-1.3-2-3.4-2.2.8a8 8 0 0 0-2.6-1.5L14 2.5h-4l-.5 2.6a8 8 0 0 0-2.6 1.5l-2.2-.8-2 3.4L4.6 10.5a7.97 7.97 0 0 0 0 3L2.7 14.8l2 3.4 2.2-.8a8 8 0 0 0 2.6 1.5L10 21.5h4l.5-2.6a8 8 0 0 0 2.6-1.5l2.2.8 2-3.4-1.9-1.3Z" />
    </svg>
  );
}
