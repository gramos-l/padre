"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

const TABS = [
  { href: "/", label: "Resumen", icon: IconResumen },
  { href: "/gastos", label: "Gastos", icon: IconGastos },
  { href: "/importar", label: "Importar", icon: IconImportar },
  { href: "/proyeccion", label: "Proyección", icon: IconProyeccion },
  { href: "/ajustes", label: "Ajustes", icon: IconAjustes },
] as const;

export function TabBar() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [indicador, setIndicador] = useState<{ left: number; width: number } | null>(null);

  const activeIndex = TABS.findIndex((tab) => (tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href)));

  useLayoutEffect(() => {
    const nav = navRef.current;
    const el = tabRefs.current[activeIndex];
    if (!nav || !el) return;
    const navRect = nav.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    setIndicador({ left: elRect.left - navRect.left, width: elRect.width });
  }, [activeIndex]);

  return (
    <nav className="tabbar" aria-label="Navegación principal" ref={navRef}>
      {indicador && (
        <div
          className="tab-indicator"
          aria-hidden="true"
          style={{ transform: `translateX(${indicador.left}px)`, width: indicador.width }}
        />
      )}
      {TABS.map((tab, i) => {
        const active = i === activeIndex;
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            className="tab"
            aria-current={active ? "page" : undefined}
          >
            <Icon />
            <span>{tab.label}</span>
          </Link>
        );
      })}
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
