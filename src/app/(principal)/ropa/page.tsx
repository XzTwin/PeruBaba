import { PlusIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { Buscador } from "@/components/buscador";
import { Cuadricula } from "@/components/cuadricula";
import { IconoCategoria } from "@/components/icono-categoria";
import { estiloPastilla } from "@/components/pastilla";
import { Seccion, SeccionCargando } from "@/components/seccion";
import { buttonVariants } from "@/components/ui/button";
import { agrupar, soloConVenta, type Opcion } from "@/lib/atributos";
import { rutaBuscar, SIN_FILTROS } from "@/lib/busqueda";
import { obtenerCategorias, obtenerIconos } from "@/lib/datos/categorias";
import { buscarPublicaciones, obtenerOpcionesEnVenta } from "@/lib/datos/publicaciones";
import { ESTADOS } from "@/lib/estados";
import { cn } from "@/lib/utils";

const ROPA = "ropa";

export const metadata: Metadata = {
  title: "Ropa y moda",
  description:
    "Casacas, zapatillas, vestidos y más, de gente de Lima y Callao. Busca por talla, prenda o marca.",
  alternates: { canonical: "/ropa" },
};

/** La portada de ropa y moda: por aquí se entra a su propia navegación. */
export default function Ropa() {
  return (
    <>
      <section className="contenedor pt-3 md:pt-10">
        <h1 className="text-[2rem] leading-[1.02] font-extrabold tracking-[-0.015em] md:text-[3.25rem]">
          Ropa y moda
        </h1>
        <div className="mt-5 max-w-2xl md:mt-6">
          <Buscador
            etiqueta="Buscar en ropa y moda"
            ejemplo="Prueba con: casaca talla M"
            conservar={{ categoria: ROPA }}
          />
        </div>
      </section>

      <Suspense fallback={<SeccionCargando titulo="Recién llegado" cantidad={8} />}>
        <Contenido />
      </Suspense>

      <section className="contenedor mt-14 md:mt-20">
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5 rounded-2xl bg-secondary px-5 py-7 md:px-10 md:py-9">
          <div className="max-w-md">
            <h2 className="text-2xl leading-tight font-extrabold md:text-3xl">
              ¿Tienes ropa que ya no usas?
            </h2>
            <p className="mt-2 text-muted-foreground">
              Tómale fotos y ponle precio. Se publica en menos de un minuto.
            </p>
          </div>
          <Link href="/vender" className={buttonVariants({ className: "max-sm:w-full" })}>
            <PlusIcon aria-hidden weight="bold" />
            Vender una prenda
          </Link>
        </div>
      </section>
    </>
  );
}

const ruta = (atributo: string, opcion: string) =>
  rutaBuscar({ categoria: ROPA, atributos: { [atributo]: [opcion] } });

async function Contenido() {
  // Sin esto, compilar la web necesitaría la base encendida.
  await connection();
  const [categorias, enVenta, iconos, { lista, total }] = await Promise.all([
    obtenerCategorias(),
    obtenerOpcionesEnVenta(),
    obtenerIconos(ROPA),
    buscarPublicaciones({ ...SIN_FILTROS, categoria: ROPA }),
  ]);
  const { atributos } = categorias.find(({ id }) => id === ROPA)!;
  // Solo lo que hay: nadie debe tocar una talla y llegar a una página vacía.
  const opciones = Object.fromEntries(
    soloConVenta(atributos, enVenta[ROPA]).map((atributo) => [atributo.id, atributo.opciones]),
  );

  return (
    <>
      <nav aria-label="Para quién" className="contenedor mt-5">
        {/* En el celular, la gente grande arriba y los niños abajo. */}
        <ul className="grid grid-cols-6 gap-2 md:flex">
          {opciones.genero?.map(({ id, nombre }) => (
            <li key={id} className="col-span-2 nth-[-n+2]:col-span-3">
              <Link
                href={ruta("genero", id)}
                className={cn(estiloPastilla, "justify-center font-heading font-bold md:px-7")}
              >
                {nombre}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Perchero prendas={opciones.tipo ?? []} iconos={iconos} />

      {total > 0 && (
        <Seccion
          titulo="Recién llegado"
          verTodo={total > 8 ? rutaBuscar({ categoria: ROPA }) : undefined}
        >
          <Cuadricula lista={lista.slice(0, 8)} primeras={2} />
        </Seccion>
      )}

      {opciones.talla && (
        <Seccion titulo="Busca tu talla">
          <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
            {agrupar(opciones.talla).map(({ titulo, opciones: suyas }) => (
              <div key={titulo}>
                {titulo && (
                  <h3 className="mb-2.5 font-sans text-base font-semibold text-muted-foreground">
                    {titulo}
                  </h3>
                )}
                <Enlaces atributo="talla" opciones={suyas} />
              </div>
            ))}
          </div>
        </Seccion>
      )}

      {opciones.marca && (
        <Seccion titulo="Por marca">
          <Enlaces atributo="marca" opciones={opciones.marca} />
        </Seccion>
      )}

      {total > 0 && (
        <Seccion titulo="Por estado">
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {ESTADOS.map(({ id, nombre, frase }) => (
              <li key={id}>
                <Link
                  href={rutaBuscar({ categoria: ROPA, estados: [id] })}
                  className="block h-full rounded-lg border-[1.5px] border-input px-4 py-2.5 transition-colors hover:border-foreground"
                >
                  <span className="font-heading font-bold">{nombre}</span>
                  <span className="block text-sm leading-snug text-muted-foreground">{frase}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Seccion>
      )}
    </>
  );
}

function Enlaces({ atributo, opciones }: { atributo: string; opciones: Opcion[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {opciones.map(({ id, nombre }) => (
        <li key={id}>
          <Link
            href={ruta(atributo, id)}
            className={cn(estiloPastilla, "min-w-13 justify-center")}
          >
            {nombre}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Las prendas, colgadas de una barra como en una tienda. */
function Perchero({ prendas, iconos }: { prendas: Opcion[]; iconos: Record<string, string> }) {
  if (prendas.length === 0) return null;
  return (
    <nav aria-label="Prendas" className="contenedor mt-5 px-0 md:mt-8 md:px-8">
      <ul className="flex overflow-x-auto px-2 [scrollbar-width:none] md:grid md:grid-cols-6 md:gap-y-4 md:px-0 lg:grid-cols-9">
        {prendas.map(({ id, nombre }) => (
          <li
            key={id}
            // En el celular la barra corre con las prendas; en computadora cruza toda la fila.
            className="relative w-24 shrink-0 before:absolute before:top-2 before:left-0 before:h-[3px] before:bg-foreground max-md:before:right-0 max-md:first:before:-left-2 max-md:last:before:-right-2 md:w-auto md:max-lg:nth-[6n+1]:before:w-[600%] lg:nth-[9n+1]:before:w-[900%]"
          >
            <Link
              href={ruta("tipo", id)}
              className="group relative flex h-full flex-col items-center rounded-lg px-0.5 pb-1.5 text-center text-sm leading-tight font-semibold"
            >
              <span className="flex origin-top flex-col items-center transition-transform duration-300 group-hover:rotate-6">
                <svg
                  aria-hidden
                  viewBox="0 0 16 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  className="h-6 w-4"
                >
                  <path d="M3 8a5 5 0 1 1 7.5 4.3C9 13.2 8 14 8 16v8" />
                </svg>
                <span className="flex size-16 items-center justify-center rounded-full bg-secondary text-marca-texto transition-colors group-hover:bg-accent md:size-20">
                  <IconoCategoria trazo={iconos[id] ?? ""} className="md:size-10" />
                </span>
              </span>
              <span className="mt-2">{nombre}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
