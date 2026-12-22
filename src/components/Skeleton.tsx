/**
 * Pantalla de carga. La clave para que no parpadee es que el "armazón" de la
 * pantalla (título y subtítulo) es el mismo que el de la pantalla real: al
 * llegar el contenido solo cambia la zona de datos, no la pantalla entera.
 * Además esa zona arranca invisible y con retardo, así que una navegación
 * rápida nunca llega a enseñar los bloques grises.
 */
export function SkeletonPantalla({
  titulo,
  subtitulo,
  filas = 5,
  conSelectorMes = false,
  conGrafico = false,
  espacioSubtitulo = "mb-6",
}: {
  titulo: string;
  /** Texto real si es fijo; `null` para una barra gris (p. ej. el email). */
  subtitulo?: string | null;
  filas?: number;
  conSelectorMes?: boolean;
  conGrafico?: boolean;
  /** Debe coincidir con el margen del subtítulo de la pantalla real, o el
   *  contenido da un salto vertical al sustituir al esqueleto. */
  espacioSubtitulo?: "mb-6" | "mb-8";
}) {
  return (
    <main className="flex-1 px-5 pt-10 pb-28 max-w-device mx-auto w-full">
      <h1 className="text-[1.75rem] font-bold text-label mb-1">{titulo}</h1>

      {subtitulo === null ? (
        <div className={`skeleton-zona ${espacioSubtitulo}`}>
          <div className="skeleton-bloque h-4 w-48 rounded" />
        </div>
      ) : subtitulo ? (
        <p className={`text-label-2 text-[0.9375rem] ${espacioSubtitulo}`}>{subtitulo}</p>
      ) : null}

      <div className="skeleton-zona">
        {conSelectorMes && <div className="skeleton-bloque h-11 w-40 rounded-md mx-auto mb-6" />}
        {conGrafico && <div className="skeleton-bloque h-[290px] w-full rounded-[22px] mb-6" />}

        <div className="list">
          {Array.from({ length: filas }).map((_, i) => (
            <div className="list-row" key={i}>
              <div className="skeleton-bloque h-4 w-40 rounded" />
              <div className="skeleton-bloque h-4 w-14 rounded" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
