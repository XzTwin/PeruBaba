import type { CSSProperties } from "react";

import { formatearPrecio } from "@/lib/formato";
import { cn } from "@/lib/utils";

/**
 * La firma visual de la app: el precio en una etiqueta blanca que parece
 * recortada de la esquina de la foto.
 */
export function EtiquetaPrecio({
  centimos,
  className,
}: {
  centimos: number;
  className?: string;
}) {
  const precio = formatearPrecio(centimos);
  return (
    <span
      className={cn("etiqueta-precio", className)}
      style={{ "--letras": precio.length } as CSSProperties}
    >
      {precio}
    </span>
  );
}
