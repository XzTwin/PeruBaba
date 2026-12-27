import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import type { FormEventHandler, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const PASOS = ["Fotos", "Qué es y cuánto pides", "Cómo está"] as const;

/** Avance arriba, contenido al medio y el botón siempre al alcance del pulgar. */
export function MarcoAsistente({
  paso,
  atras,
  salir,
  boton,
  alEnviar,
  children,
}: {
  paso: number;
  atras?: () => void;
  salir?: () => void;
  boton?: ReactNode;
  alEnviar?: FormEventHandler;
  children: ReactNode;
}) {
  return (
    <form onSubmit={alEnviar} noValidate className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 -mx-4 bg-background px-4 pt-[env(safe-area-inset-top)] pb-2 md:static md:mx-0 md:px-0">
        <div className="flex h-14 items-center">
          <button
            type="button"
            aria-label="Volver"
            onClick={atras}
            className="-ml-2.5 flex size-11 items-center justify-center rounded-full hover:bg-secondary"
          >
            <ArrowLeftIcon aria-hidden weight="bold" className="size-6" />
          </button>
          <p className="flex-1 pl-1 font-semibold">
            Paso {paso} de {PASOS.length}
          </p>
          <Button
            type="button"
            variant="link"
            size="texto"
            className="-mr-2 px-2"
            onClick={salir}
            disabled={!salir}
          >
            Salir
          </Button>
        </div>
        <div aria-hidden className="flex gap-1.5">
          {PASOS.map((nombre, i) => (
            <span
              key={nombre}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors duration-300",
                i < paso ? "bg-primary" : "bg-border",
              )}
            />
          ))}
        </div>
      </header>
      <div className="flex-1 pt-5 pb-8">{children}</div>
      {boton && (
        <div className="sticky bottom-0 z-10 -mx-4 border-t bg-background px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:mx-0 md:px-0 md:pb-8">
          {boton}
        </div>
      )}
    </form>
  );
}

export function AsistenteCargando() {
  return (
    <MarcoAsistente paso={1}>
      <div role="status" aria-label="Cargando">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="mt-6 h-72 rounded-2xl" />
      </div>
    </MarcoAsistente>
  );
}
