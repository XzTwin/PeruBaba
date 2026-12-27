"use client";

import { ShareNetworkIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

/** Abre el menú de compartir del celular. En computadora, copia el enlace. */
export function BotonCompartir({
  ruta,
  titulo,
  soloIcono = false,
}: {
  ruta: string;
  titulo: string;
  /** Para ponerlo sobre una foto. */
  soloIcono?: boolean;
}) {
  async function compartir() {
    const url = new URL(ruta, window.location.origin).toString();
    const esTactil = window.matchMedia("(pointer: coarse)").matches;
    if (esTactil && navigator.share) {
      // Si cierra el menú sin elegir nada, no pasa nada.
      return navigator.share({ title: titulo, url }).catch(() => {});
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Enlace copiado");
    } catch {
      toast.error("No se pudo copiar el enlace");
    }
  }

  if (soloIcono) {
    return (
      <Button
        variant="secondary"
        size="icon"
        aria-label="Compartir"
        className="bg-background/92 shadow-md"
        onClick={compartir}
      >
        <ShareNetworkIcon aria-hidden weight="bold" className="size-5.5" />
      </Button>
    );
  }
  return (
    <Button variant="outline" size="sm" onClick={compartir}>
      <ShareNetworkIcon aria-hidden weight="bold" />
      Compartir
    </Button>
  );
}
