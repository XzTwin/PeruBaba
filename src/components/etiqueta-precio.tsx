import { cn } from "@/lib/utils";
import { formatearPrecio } from "@/lib/formato";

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
  return <span className={cn("etiqueta-precio", className)}>{formatearPrecio(centimos)}</span>;
}
