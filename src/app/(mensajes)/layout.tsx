import { Suspense } from "react";

import { BarraInferior, BarraInferiorCargando } from "@/components/barra-inferior";
import { Cabecera } from "@/components/cabecera";
import { SaltarAlContenido } from "@/components/saltar-al-contenido";

import { SinConversacion } from "./sin-conversacion";

/** En el celular, una conversación ocupa toda la pantalla: los menús quedan en la lista. */
export default function DisenoMensajes({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SaltarAlContenido />
      <SinConversacion>
        <Cabecera />
      </SinConversacion>
      <main id="contenido" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </main>
      <SinConversacion>
        <Suspense fallback={<BarraInferiorCargando />}>
          <BarraInferior />
        </Suspense>
      </SinConversacion>
    </div>
  );
}
