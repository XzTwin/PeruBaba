import { SignpostIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { EstadoVacio } from "@/components/estado-vacio";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "No encontramos esta página" };

export default function NoEncontrado() {
  return (
    <div className="contenedor">
      <header className="flex h-15 items-center md:h-18">
        <Link href="/" className="flex min-h-11 items-center rounded-lg">
          <Logo />
        </Link>
      </header>
      <main className="py-14 md:py-24">
        <EstadoVacio
          Icono={SignpostIcon}
          titulo="No encontramos esta página"
          accion={
            <Link href="/" className={buttonVariants()}>
              Ir al inicio
            </Link>
          }
        >
          <p>El enlace puede estar incompleto, o la página ya no existe.</p>
        </EstadoVacio>
      </main>
    </div>
  );
}
