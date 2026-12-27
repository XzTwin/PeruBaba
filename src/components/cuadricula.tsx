import type { Resumen } from "@/lib/datos/publicaciones";
import { cn } from "@/lib/utils";

import { TarjetaProducto } from "./tarjeta-producto";
import { Skeleton } from "./ui/skeleton";

const BASE = "grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 md:gap-x-5";

export function Cuadricula({
  lista,
  nivel,
  primeras = 0,
  angosta = false,
}: {
  lista: Resumen[];
  nivel?: "h2" | "h3";
  /** Cuántas se ven sin deslizar. */
  primeras?: number;
  /** Cuando no tiene todo el ancho de la página. */
  angosta?: boolean;
}) {
  return (
    <ul className={cn(BASE, !angosta && "lg:grid-cols-4")}>
      {lista.map((publicacion, i) => (
        <li key={publicacion.codigo}>
          <TarjetaProducto publicacion={publicacion} nivel={nivel} primera={i < primeras} />
        </li>
      ))}
    </ul>
  );
}

export function CuadriculaCargando({
  cantidad = 4,
  angosta = false,
}: {
  cantidad?: number;
  angosta?: boolean;
}) {
  return (
    <div
      role="status"
      aria-label="Cargando"
      className={cn(BASE, !angosta && "lg:grid-cols-4")}
    >
      {Array.from({ length: cantidad }, (_, i) => (
        <div key={i}>
          <Skeleton className="aspect-[1/1.21] rounded-[1.125rem]" />
          <Skeleton className="mt-3 h-5 w-4/5" />
          <Skeleton className="mt-2 h-4 w-3/5" />
        </div>
      ))}
    </div>
  );
}
