"use client";

import { Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type PuntoProyeccion = { year: number; dineroDisponible: number };

function formatearEuros(valor: number): string {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(valor);
}

export function ProyeccionChart({ datos }: { datos: PuntoProyeccion[] }) {
  return (
    <div style={{ width: "100%", height: 260 }} role="img" aria-label="Evolución del dinero disponible a lo largo de los años">
      <ResponsiveContainer>
        <LineChart data={datos} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <XAxis
            dataKey="year"
            tick={{ fontSize: 11, fill: "var(--label-2)" }}
            tickLine={false}
            axisLine={{ stroke: "var(--separator)" }}
            minTickGap={30}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "var(--label-2)" }}
            tickLine={false}
            axisLine={false}
            width={48}
            tickFormatter={(v) => formatearEuros(Number(v))}
          />
          <ReferenceLine y={0} stroke="var(--red)" strokeDasharray="4 4" />
          <Tooltip
            formatter={(value) => formatearEuros(Number(value))}
            labelFormatter={(label) => `Año ${label}`}
            contentStyle={{ background: "var(--bg-cell)", border: "1px solid var(--separator)", borderRadius: 10 }}
          />
          <Line type="monotone" dataKey="dineroDisponible" stroke="var(--accent)" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
