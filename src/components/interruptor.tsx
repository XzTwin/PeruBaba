import { useId, type ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";

/** Una fila que se enciende o se apaga tocando en cualquier parte. */
export function Interruptor({
  titulo,
  detalle,
  encendido,
  alCambiar,
  disabled,
}: {
  titulo: string;
  detalle: ReactNode;
  /** Sin definir mientras todavía no se sabe. */
  encendido: boolean | undefined;
  alCambiar: (encendido: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <label className="flex cursor-pointer items-center gap-5 py-4 has-disabled:cursor-default">
      <span className="min-w-0 flex-1">
        <span id={`${id}-titulo`} className="block text-lg font-semibold">
          {titulo}
        </span>
        <span id={`${id}-detalle`} className="block text-muted-foreground">
          {detalle}
        </span>
      </span>
      {encendido === undefined ? (
        <Skeleton className="h-8 w-13 rounded-full" />
      ) : (
        <input
          type="checkbox"
          role="switch"
          checked={encendido}
          disabled={disabled}
          onChange={({ target }) => alCambiar(target.checked)}
          aria-labelledby={`${id}-titulo`}
          aria-describedby={`${id}-detalle`}
          className="relative h-8 w-13 shrink-0 cursor-[inherit] appearance-none rounded-full bg-input transition-colors duration-150 before:absolute before:top-1 before:left-1 before:size-6 before:rounded-full before:bg-background before:transition-transform before:duration-150 checked:bg-primary checked:before:translate-x-5 disabled:opacity-55 forced-colors:appearance-auto"
        />
      )}
    </label>
  );
}
