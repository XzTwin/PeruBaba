import { BookOpenIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

import { MARCA } from "@/lib/marca";

const enlace = "flex min-h-11 items-center gap-2 underline-offset-4 hover:underline";

export function PieDePagina() {
  return (
    <footer className="mt-16 border-t bg-background pb-[calc(var(--alto-barra)+env(safe-area-inset-bottom))] md:pb-0 print:hidden">
      <div className="contenedor flex flex-wrap items-center gap-x-6 py-4 text-sm text-muted-foreground">
        {/* La ley pide que se encuentre fácil: va primero y con su ícono. */}
        <Link
          href="/libro-de-reclamaciones"
          prefetch={false}
          className={`${enlace} font-semibold text-foreground`}
        >
          <BookOpenIcon aria-hidden className="size-5.5" />
          Libro de Reclamaciones
        </Link>
        <Link href="/consejos" prefetch={false} className={enlace}>
          Consejos de compra segura
        </Link>
        <Link href="/terminos" prefetch={false} className={enlace}>
          Términos y condiciones
        </Link>
        <Link href="/privacidad" prefetch={false} className={enlace}>
          Política de privacidad
        </Link>
        <p className="py-3 md:ml-auto">{MARCA.nombre} · Lima y Callao</p>
      </div>
    </footer>
  );
}
