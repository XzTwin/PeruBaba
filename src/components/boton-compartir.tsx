"use client";

import { ShareNetworkIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

/** Abre el menú de compartir del celular. En computadora, copia el enlace. */
export function BotonCompartir({ ruta, titulo }: { ruta: string; titulo: string }) {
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

  return (
    <Button variant="outline" size="sm" onClick={compartir}>
      <ShareNetworkIcon aria-hidden weight="bold" />
      Compartir
    </Button>
  );
}
