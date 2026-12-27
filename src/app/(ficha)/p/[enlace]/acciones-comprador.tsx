"use client";

import { ChatCircleDotsIcon } from "@phosphor-icons/react/dist/ssr";
import { useState } from "react";

import { BotonGuardar } from "@/components/boton-guardar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";

/** En el celular quedan fijas abajo: escribir es lo principal de esta pantalla. */
export function AccionesComprador({
  publicacionId,
  ruta,
  vendedor,
  conCuenta,
  guardada,
}: {
  publicacionId: string;
  ruta: string;
  vendedor: string;
  conCuenta: boolean;
  guardada: boolean;
}) {
  const [avisando, setAvisando] = useState(false);

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t bg-background px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:static md:mt-6 md:border-0 md:p-0">
        <BotonGuardar
          publicacionId={publicacionId}
          ruta={ruta}
          conCuenta={conCuenta}
          guardada={guardada}
        />
        <Button className="min-w-0 flex-1 px-4" onClick={() => setAvisando(true)}>
          <ChatCircleDotsIcon aria-hidden weight="fill" />
          <span className="line-clamp-2 wrap-anywhere">Escribirle a {vendedor}</span>
        </Button>
      </div>

      <Dialog open={avisando} onOpenChange={setAvisando}>
        <DialogContent>
          <DialogTitle>El chat todavía no está listo</DialogTitle>
          <p className="mt-2 text-muted-foreground">
            Lo estamos terminando. Guarda esta publicación para encontrarla después en tus
            favoritos.
          </p>
          <DialogClose render={<Button className="mt-6 w-full" />}>Entendido</DialogClose>
        </DialogContent>
      </Dialog>
    </>
  );
}
