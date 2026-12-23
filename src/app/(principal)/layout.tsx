import { Suspense } from "react";

import { BarraInferior, BarraInferiorCargando } from "@/components/barra-inferior";
import { Cabecera } from "@/components/cabecera";
import { PieDePagina } from "@/components/pie-de-pagina";

export default function DisenoPrincipal({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-full bg-foreground font-bold text-background focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-5 focus:py-3"
      >
        Saltar al contenido
      </a>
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
