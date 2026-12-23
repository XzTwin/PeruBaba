import Link from "next/link";

import { MARCA } from "@/lib/marca";

const enlace = "flex min-h-11 items-center underline-offset-4 hover:underline";

export function PieDePagina() {
  return (
    <footer className="mt-16 border-t bg-background pb-[calc(var(--alto-barra)+env(safe-area-inset-bottom))] md:pb-0">
      <div className="contenedor flex flex-wrap items-center gap-x-6 py-4 text-sm text-muted-foreground">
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
