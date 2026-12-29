"use client";

import { StarIcon } from "@phosphor-icons/react/dist/ssr";

import { alAbrir } from "@/components/al-abrir";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useCapa } from "@/lib/use-capa";

/** `persona` es el nombre de quien recibe la reseña. */
export type DatosDeResena = { venta: string; persona: string; alDejarla?: () => void };

const Formulario = alAbrir(() =>
  import("./formulario-resena").then(({ FormularioResena }) => FormularioResena),
);

/** Un botón que abre las estrellas. */
export function DejarResena({ className, ...datos }: DatosDeResena & { className?: string }) {
  const capa = useCapa("resena");
  return (
    <>
      <Button size="sm" className={className} onClick={() => capa.abrir(datos.venta)}>
        <StarIcon aria-hidden weight="fill" />
        Dejar reseña
      </Button>
      <Dialog open={capa.valor === datos.venta} onOpenChange={(abre) => !abre && capa.cerrar()}>
        <DialogContent>
          <Formulario {...datos} cerrar={capa.cerrar} />
        </DialogContent>
      </Dialog>
    </>
  );
}
