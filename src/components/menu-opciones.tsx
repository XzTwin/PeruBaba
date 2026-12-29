"use client";

import type { Icon } from "@phosphor-icons/react";
import { DotsThreeVerticalIcon } from "@phosphor-icons/react/dist/ssr";

import { cn } from "@/lib/utils";

import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";

/** Los tres puntos: lo que se hace pocas veces no ocupa lugar en la pantalla. */
export function MenuOpciones({
  opciones,
  abierto,
  abrir,
  cerrar,
  className,
}: {
  opciones: { texto: string; Icono: Icon; alTocar: () => void }[];
  abierto: boolean;
  abrir: () => void;
  cerrar: () => void;
  className?: string;
}) {
  return (
    <>
      <Button
        variant="secondary"
        size="icon"
        aria-label="Más opciones"
        className={cn("shrink-0 bg-transparent", className)}
        onClick={abrir}
      >
        <DotsThreeVerticalIcon aria-hidden weight="bold" />
      </Button>
      <Dialog open={abierto} onOpenChange={(abre) => !abre && cerrar()}>
        <DialogContent className="pt-3">
          <DialogTitle className="sr-only">Opciones</DialogTitle>
          <ul className="divide-y overflow-y-auto">
            {opciones.map(({ texto, Icono, alTocar }) => (
              <li key={texto}>
                <button
                  type="button"
                  onClick={alTocar}
                  className="flex min-h-14 w-full items-center gap-3 py-1.5 text-left font-semibold"
                >
                  <Icono aria-hidden className="size-6 shrink-0 text-muted-foreground" />
                  {texto}
                </button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
