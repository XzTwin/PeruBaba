import { ChatCircleDotsIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { Suspense } from "react";

import { EstadoVacio } from "@/components/estado-vacio";
import { obtenerConversaciones } from "@/lib/datos/mensajes";
import { obtenerSesion } from "@/lib/sesion";

export const metadata: Metadata = { title: "Mensajes" };

/** La lista está en `layout.tsx`. Aquí va lo que se ve a su lado en escritorio. */
export default function Mensajes() {
  return (
    <Suspense>
      <EligeUna />
    </Suspense>
  );
}

async function EligeUna() {
  if (!(await obtenerSesion()) || (await obtenerConversaciones()).length === 0) return null;
  return (
    <div className="hidden flex-1 items-center border-l md:flex">
      <EstadoVacio Icono={ChatCircleDotsIcon} nivel="h2" titulo="Elige una conversación">
        <p>Se abrirá aquí.</p>
      </EstadoVacio>
    </div>
  );
}
