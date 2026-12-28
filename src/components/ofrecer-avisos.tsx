"use client";

import { BellRingingIcon } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAvisos } from "@/lib/avisos/este-equipo";
import { cn } from "@/lib/utils";

/**
 * Ofrece avisos cuando ya hay algo que esperar. El navegador pregunta recién si toca que sí:
 * quien le dice «no» al navegador ya no puede cambiarlo desde la app.
 */
export function OfrecerAvisos({
  clave,
  children,
  className,
}: {
  clave: string;
  children: ReactNode;
  className?: string;
}) {
  const { ofrecer, ocupado, cambiar, noOfrecer } = useAvisos(clave);
  if (!ofrecer) return null;

  async function activar() {
    try {
      if ((await cambiar(true)) === "encendido") toast.success("Listo. Te avisaremos aquí.");
    } catch {
      toast.error("No se pudieron activar. Revisa tu internet y vuelve a intentar.");
    }
  }

  return (
    <div className={cn("flex animate-aparecer flex-wrap items-center gap-x-5 gap-y-1", className)}>
      <p className="flex flex-1 basis-56 items-center gap-2.5 font-semibold">
        <BellRingingIcon aria-hidden weight="fill" className="size-6 shrink-0" />
        <span className="wrap-anywhere">{children}</span>
      </p>
      <div className="flex flex-wrap items-center gap-x-5">
        <Button variant="outline" size="sm" disabled={ocupado} onClick={activar}>
          Sí, avísame
        </Button>
        <Button variant="link" size="texto" disabled={ocupado} onClick={noOfrecer}>
          Ahora no
        </Button>
      </div>
    </div>
  );
}
