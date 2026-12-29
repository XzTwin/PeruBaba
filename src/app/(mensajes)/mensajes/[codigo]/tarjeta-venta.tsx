"use client";

import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { ConfirmarCompra } from "@/components/ventas/confirmar-compra";
import { DejarResena } from "@/components/ventas/dejar-resena";
import type { Conversacion } from "@/lib/chat/conversaciones";
import type { Mensaje } from "@/lib/chat/mensajes";
import { YA_SE_VENDIO } from "@/lib/chat/respuestas";
import { NO_FUI_YO } from "@/lib/ventas";

/** Lo que toca hacer con la venta, justo encima de donde se escribe. Casi siempre, nada. */
export function TarjetaVenta({
  conversacion: { venta, soyVendedor, producto, persona },
  mensajes,
  alCambiar,
  vender,
}: {
  conversacion: Conversacion;
  mensajes: Mensaje[];
  alCambiar: () => void;
  vender: () => void;
}) {
  const nombre = persona.nombre.split(" ")[0];
  const miUltimo = mensajes.findLast(({ mio }) => mio)?.texto;

  if (venta?.situacion === "confirmada") {
    if (venta.resenada) return null;
    return (
      <Franja texto={`¿Cómo te fue con ${nombre}?`}>
        <DejarResena venta={venta.id} persona={nombre} alDejarla={alCambiar} />
      </Franja>
    );
  }
  if (venta && !soyVendedor) {
    if (venta.situacion === "por-confirmar") {
      return (
        <Franja texto={`¿Le compraste esto a ${nombre}?`}>
          <ConfirmarCompra venta={venta.id} alResponder={alCambiar} />
        </Franja>
      );
    }
    // Solo mientras sea lo último que dijo: después ya no viene al caso.
    if (miUltimo !== NO_FUI_YO) return null;
    return (
      <Franja texto="Dijiste que no fuiste tú. ¿Te equivocaste?">
        <ConfirmarCompra venta={venta.id} soloSi alResponder={alCambiar} />
      </Franja>
    );
  }
  if (venta?.situacion === "rechazada") {
    return (
      <Franja texto={`${nombre} dice que no lo compró.`}>
        <Button variant="outline" size="sm" onClick={vender}>
          Elegir a otra persona
        </Button>
      </Franja>
    );
  }
  if (soyVendedor && producto?.situacion === "activa" && miUltimo === YA_SE_VENDIO) {
    return (
      <Franja texto="Márcala como vendida y nadie más te escribirá por ella.">
        <Button variant="outline" size="sm" onClick={vender}>
          Marcar como vendida
        </Button>
      </Franja>
    );
  }
  return null;
}

// Con el teclado abierto en un celular chico, el lugar es para los mensajes.
const Franja = ({ texto, children }: { texto: string; children: ReactNode }) => (
  <div className="flex animate-aparecer flex-wrap items-center gap-x-4 gap-y-2 border-t px-4 py-3 md:px-6 [@media(height<26rem)]:hidden">
    <p className="flex-1 basis-52 font-semibold">{texto}</p>
    {children}
  </div>
);
