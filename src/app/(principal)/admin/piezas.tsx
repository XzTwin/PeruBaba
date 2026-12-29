import { CaretRightIcon, CheckCircleIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { BotonAtras } from "@/components/boton-atras";
import { EstadoVacio } from "@/components/estado-vacio";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/** El título sale al instante y lo demás, cuando llega. */
export function Pantalla({
  volver,
  titulo,
  children,
}: {
  volver: string;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <>
      <div className="flex items-center gap-1 print:hidden">
        <BotonAtras href={volver} />
        <h1 className="text-3xl leading-tight font-extrabold">{titulo}</h1>
      </div>
      <Suspense
        fallback={
          <div role="status" aria-label="Cargando">
            <Skeleton className="mt-6 h-64" />
          </div>
        }
      >
        {children}
      </Suspense>
    </>
  );
}

export const Lista = ({ children }: { children: ReactNode }) => (
  <ul className="mt-3 divide-y border-y">{children}</ul>
);

export function Fila({
  href,
  titulo,
  detalle,
  extra,
}: {
  href: string;
  titulo: ReactNode;
  detalle: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <li>
      <Link href={href} className="flex min-h-18 items-center gap-3 py-3">
        <span className="min-w-0 flex-1 leading-snug">
          <span className="block font-semibold wrap-anywhere">{titulo}</span>
          <span className="mt-0.5 block text-sm text-muted-foreground">{detalle}</span>
        </span>
        {extra}
        <CaretRightIcon aria-hidden weight="bold" className="size-4.5 text-muted-foreground" />
      </Link>
    </li>
  );
}

export const TodoAlDia = ({ children }: { children: ReactNode }) => (
  <EstadoVacio
    Icono={CheckCircleIcon}
    nivel="h2"
    titulo="Todo al día"
    className="py-12"
    accion={
      <Link href="/admin" className={buttonVariants({ variant: "outline" })}>
        Volver a Administrar
      </Link>
    }
  >
    <p>{children}</p>
  </EstadoVacio>
);
