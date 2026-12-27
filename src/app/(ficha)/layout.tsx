import Link from "next/link";

import { BotonAtras } from "@/components/boton-atras";
import { Cabecera } from "@/components/cabecera";
import { Logo } from "@/components/logo";
import { PieDePagina } from "@/components/pie-de-pagina";
import { SaltarAlContenido } from "@/components/saltar-al-contenido";

/** Una publicación: en el celular, la barra de abajo es para escribir y guardar. */
export default function DisenoFicha({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SaltarAlContenido />
      <div className="hidden md:contents">
        <Cabecera />
      </div>
      <header className="contenedor flex h-15 items-center gap-1 md:hidden">
        <BotonAtras />
        <Link href="/" className="flex min-h-11 items-center rounded-lg">
          <Logo />
        </Link>
      </header>
      <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <PieDePagina />
    </div>
  );
}
