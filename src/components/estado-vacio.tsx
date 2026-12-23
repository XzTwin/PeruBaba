import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Pantalla o sección sin contenido: dice qué pasa y qué se puede hacer. */
export function EstadoVacio({
  Icono,
  titulo,
  children,
  accion,
  nivel: Titulo = "h1",
  className,
}: {
  Icono: Icon;
  titulo: string;
  children?: ReactNode;
  accion?: ReactNode;
  nivel?: "h1" | "h2" | "h3";
  className?: string;
}) {
  return (
    <div className={cn("mx-auto flex max-w-sm flex-col items-center text-center", className)}>
      <span className="flex size-18 items-center justify-center rounded-full bg-secondary text-marca-texto">
        <Icono aria-hidden className="size-9" />
      </span>
      <Titulo className="mt-5 text-2xl leading-tight font-bold">{titulo}</Titulo>
      {children && <div className="mt-2 text-muted-foreground">{children}</div>}
      {accion && <div className="mt-6">{accion}</div>}
    </div>
  );
}
