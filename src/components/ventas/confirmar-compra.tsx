"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { responderVenta } from "@/lib/acciones/ventas";
import { SIN_INTERNET } from "@/lib/sin-internet";
import { LO_COMPRE, NO_FUI_YO } from "@/lib/ventas";

/** Quien compra dice si es verdad. Recién ahí los dos pueden dejarse una reseña. */
export function ConfirmarCompra({
  venta,
  soloSi = false,
  alResponder,
}: {
  venta: string;
  /** Para quien ya dijo que no y se equivocó. */
  soloSi?: boolean;
  alResponder?: () => void;
}) {
  const [ocupado, empezar] = useTransition();

  const responder = (compro: boolean) =>
    empezar(async () => {
      const resultado = await responderVenta({ venta, compro }).catch(() => SIN_INTERNET);
      if (resultado.ok) alResponder?.();
      else toast.error(resultado.mensaje);
    });

  return (
    <div className="flex flex-wrap gap-2.5">
      <Button
        size="sm"
        variant={soloSi ? "outline" : "default"}
        disabled={ocupado}
        onClick={() => responder(true)}
      >
        {LO_COMPRE}
      </Button>
      {!soloSi && (
        <Button size="sm" variant="outline" disabled={ocupado} onClick={() => responder(false)}>
          {NO_FUI_YO}
        </Button>
      )}
    </div>
  );
}
