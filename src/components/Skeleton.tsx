export function SkeletonPantalla({ titulo, filas = 5 }: { titulo: string; filas?: number }) {
  return (
    <main className="flex-1 px-5 pt-10 pb-28 max-w-device mx-auto w-full skeleton-fade-in">
      <h1 className="text-[1.75rem] font-bold text-label mb-1">{titulo}</h1>
      <div className="h-4 w-32 rounded mb-6 animate-pulse" style={{ background: "var(--fill-2)" }} />
      <div className="list">
        {Array.from({ length: filas }).map((_, i) => (
          <div className="list-row" key={i}>
            <div className="h-4 w-40 rounded animate-pulse" style={{ background: "var(--fill-2)" }} />
            <div className="h-4 w-14 rounded animate-pulse" style={{ background: "var(--fill-2)" }} />
          </div>
        ))}
      </div>
    </main>
  );
}
