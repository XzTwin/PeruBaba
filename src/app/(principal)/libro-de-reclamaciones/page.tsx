import type { Metadata } from "next";

import { AvisoBorrador } from "@/components/pagina-legal";
import { EMPRESA } from "@/lib/legal";
import { MARCA } from "@/lib/marca";

import { Libro } from "./libro";

export const metadata: Metadata = {
  title: "Libro de Reclamaciones",
  description: `Presenta un reclamo o una queja a ${MARCA.nombre}. No necesitas una cuenta.`,
};

export default function PaginaLibro() {
  return (
    <div className="contenedor max-w-2xl pt-6 md:pt-12">
      {/* Una palabra tan larga tiene que entrar en 320 px, también con la letra grande. */}
      <h1 className="text-[min(2.125rem,12vw)] leading-[1.08] font-extrabold md:text-5xl print:hidden">
        Libro de Reclamaciones
      </h1>
      <Libro>
        <p className="mt-3 text-lg">
          Si algo de {MARCA.nombre} no funcionó como debía, déjalo por escrito aquí. No necesitas una
          cuenta.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          {MARCA.nombre} es un servicio de {EMPRESA.razonSocial}, con RUC {EMPRESA.ruc} y dirección en{" "}
          {EMPRESA.domicilio}.
        </p>
        <AvisoBorrador>Faltan los datos de la empresa.</AvisoBorrador>
      </Libro>
    </div>
  );
}
