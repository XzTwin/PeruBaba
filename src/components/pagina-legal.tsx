import type { ReactNode } from "react";

import { FECHA_LEGAL } from "@/lib/legal";

import { Aviso } from "./aviso";

/** Va en todo texto legal hasta que lo apruebe un abogado. */
export const AvisoBorrador = ({ children }: { children: string }) => (
  <Aviso className="mt-6">
    <p>
      <strong>BORRADOR: requiere revisión legal.</strong> {children}
    </p>
  </Aviso>
);

/** Marco común de Términos y Privacidad. */
export function PaginaLegal({
  titulo,
  esencial,
  children,
}: {
  titulo: string;
  /** Resumen de arriba, para quien no va a leer todo. */
  esencial: string[];
  children: ReactNode;
}) {
  return (
    <article className="contenedor max-w-3xl pt-6 md:pt-12">
      <h1 className="text-[2.125rem] leading-[1.08] font-extrabold md:text-5xl">{titulo}</h1>
      <p className="mt-3 text-muted-foreground">Versión del {FECHA_LEGAL}</p>

      <AvisoBorrador>Este texto todavía no es definitivo.</AvisoBorrador>

      <section className="mt-9">
        <h2 className="text-2xl font-bold">Lo esencial</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-lg marker:text-primary">
          {esencial.map((punto) => (
            <li key={punto}>{punto}</li>
          ))}
        </ul>
      </section>

      <div className="mt-9 space-y-9 [&_h2]:text-2xl [&_h2]:font-bold [&_li]:pl-0.5 [&_p]:mt-3 [&_section]:border-t [&_section]:pt-8 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </article>
  );
}
