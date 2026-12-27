import { Suspense } from "react";

import { BarraInferior, BarraInferiorCargando } from "@/components/barra-inferior";
import { Cabecera } from "@/components/cabecera";
import { PieDePagina } from "@/components/pie-de-pagina";
import { SaltarAlContenido } from "@/components/saltar-al-contenido";

export default function DisenoPrincipal({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SaltarAlContenido />
      <Cabecera />
      <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <PieDePagina />
      <Suspense fallback={<BarraInferiorCargando />}>
        <BarraInferior />
      </Suspense>
    </div>
  );
}
