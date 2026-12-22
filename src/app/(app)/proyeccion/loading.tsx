import { SkeletonPantalla } from "@/components/Skeleton";

export default function Cargando() {
  return (
    <SkeletonPantalla
      titulo="Proyección"
      subtitulo="Dinero disponible a lo largo del tiempo"
      conGrafico
      filas={4}
    />
  );
}
