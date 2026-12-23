import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { BotonAtras } from "./boton-atras";
import { EtiquetaPrecio } from "./etiqueta-precio";
import { Logo } from "./logo";

/** Pantallas para entrar y completar el perfil: sin menús, para no distraer. */
export function MarcoEntrada({ atras = false, children }: { atras?: boolean; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-2">
      <div aria-hidden className="hidden lg:block">
        <div className="sticky top-0">
          <Image
            src="/ejemplos/lampara.svg"
            alt=""
            width={400}
            height={400}
            unoptimized
            className="h-dvh w-full object-cover"
          />
          <EtiquetaPrecio
            centimos={6500}
            className="absolute bottom-[12%] left-0 pl-10 [--etiqueta:6.5rem]"
          />
        </div>
      </div>
      <div className="mx-auto w-full max-w-lg px-5 pb-[calc(2.5rem+env(safe-area-inset-bottom))] sm:px-8 lg:py-8">
        <header className="flex h-15 items-center gap-1">
          {atras && <BotonAtras />}
          <Link href="/" className="flex min-h-11 items-center rounded-lg">
            <Logo />
          </Link>
        </header>
        <main className="pt-6 lg:pt-14">{children}</main>
      </div>
    </div>
  );
}
