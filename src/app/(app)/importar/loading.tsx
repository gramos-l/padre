import { SkeletonPantalla } from "@/components/Skeleton";

export default function Cargando() {
  return <SkeletonPantalla titulo="Importar" subtitulo="Extracto bancario (CSV o Excel)" filas={1} />;
}
