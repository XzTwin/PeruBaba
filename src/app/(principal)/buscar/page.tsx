import { BinocularsIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Aviso } from "@/components/aviso";
import { Buscador } from "@/components/buscador";
import { Cuadricula, CuadriculaCargando } from "@/components/cuadricula";
import { EstadoVacio } from "@/components/estado-vacio";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { soloConVenta } from "@/lib/atributos";
import {
  leerFiltros,
  POR_PAGINA,
  quedanMas,
  rutaBuscar,
  type Filtros,
} from "@/lib/busqueda";
import { describirCategoria } from "@/lib/categorias";
import { obtenerCategorias } from "@/lib/datos/categorias";
import { obtenerDistritos } from "@/lib/datos/distritos";
import { buscarPublicaciones, obtenerOpcionesEnVenta } from "@/lib/datos/publicaciones";

import { Explorador } from "./explorador";
import { VerMas } from "./ver-mas";

type Props = PageProps<"/buscar">;

/** "«bicicleta» en Lince", "Vestidos para mujer talla M cerca de Surco", "Todo lo que se vende" */
async function describirBusqueda({ texto, categoria, atributos, distrito, cercanos }: Filtros) {
  const [categorias, distritos] = await Promise.all([obtenerCategorias(), obtenerDistritos()]);
  const suya = categorias.find(({ id }) => id === categoria);
  const que = texto ? `«${texto}»` : suya && describirCategoria(suya, atributos);
  const donde = distritos.find(({ id }) => id === distrito)?.nombre;
  return [
    que ?? "Todo lo que se vende",
    donde && `${cercanos ? "cerca de" : "en"} ${donde}`,
  ]
    .filter(Boolean)
    .join(" ");
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const filtros = leerFiltros(await searchParams, await obtenerCategorias());
  const { categoria, atributos } = filtros;
  return {
    title: await describirBusqueda(filtros),
    // En Google, solo las categorías y sus tipos: cada búsqueda sería una página repetida.
    robots: filtros.texto ? { index: false } : undefined,
    alternates: {
      canonical: rutaBuscar({ categoria, atributos: atributos.tipo && { tipo: atributos.tipo } }),
    },
  };
}

export default function Buscar({ searchParams }: Props) {
  return (
    <div className="contenedor pt-2 md:pt-8">
      <Suspense fallback={<Cargando />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Contenido({ searchParams }: Pick<Props, "searchParams">) {
  const [todas, enVenta] = await Promise.all([obtenerCategorias(), obtenerOpcionesEnVenta()]);
  const filtros = leerFiltros(await searchParams, todas);
  // Los filtros ofrecen lo que hay: elegir una talla no debe llevar a una página vacía.
  const categorias = todas.map((categoria) => ({
    ...categoria,
    atributos: soloConVenta(
      categoria.atributos,
      enVenta[categoria.id],
      categoria.id === filtros.categoria ? filtros.atributos : undefined,
    ),
  }));

  return (
    <>
      <div className="max-w-2xl">
        <Buscador
          key={filtros.texto}
          texto={filtros.texto}
          conservar={{ distrito: filtros.distrito, cercanos: filtros.cercanos ? "1" : undefined }}
        />
      </div>
      <Explorador
        titulo={await describirBusqueda(filtros)}
        filtros={filtros}
        categorias={categorias}
        distritos={await obtenerDistritos()}
      >
        <Suspense fallback={<CuadriculaCargando cantidad={6} angosta />}>
          <Resultados filtros={filtros} />
        </Suspense>
      </Explorador>
    </>
  );
}

async function Resultados({ filtros }: { filtros: Filtros }) {
  const { lista, total, parcial } = await buscarPublicaciones(filtros);
  const { texto, distrito, cercanos } = filtros;

  if (total === 0) {
    const sinFiltros = rutaBuscar({ texto });
    const conFiltros = rutaBuscar({ ...filtros, hasta: POR_PAGINA }) !== sinFiltros;
    return (
      <EstadoVacio
        Icono={BinocularsIcon}
        nivel="h2"
        titulo="No encontramos nada así por ahora"
        className="py-8 md:py-14"
        accion={
          <div className="flex flex-col items-center gap-2">
            {distrito && !cercanos && (
              <Link
                href={rutaBuscar({ ...filtros, cercanos: true })}
                className={buttonVariants()}
              >
                Buscar también cerca
              </Link>
            )}
            <Link
              href={conFiltros ? sinFiltros : "/buscar"}
              className={buttonVariants({ variant: "outline" })}
            >
              {conFiltros ? "Quitar los filtros" : "Ver todo lo que se vende"}
            </Link>
          </div>
        }
      >
        <p>
          {conFiltros
            ? "Prueba con menos filtros o con otra palabra."
            : "Prueba con otra palabra, o más corta."}
        </p>
      </EstadoVacio>
    );
  }

  return (
    <>
      <div role="status" className="mb-4">
        {parcial ? (
          <Aviso>Nada tiene todas esas palabras. Esto es lo más parecido.</Aviso>
        ) : (
          <p className="text-muted-foreground">
            {total === 1 ? "1 publicación" : `${total} publicaciones`}
          </p>
        )}
      </div>
      <Cuadricula lista={lista} nivel="h2" primeras={4} angosta />
      {quedanMas(filtros, total) && (
        <VerMas ruta={rutaBuscar({ ...filtros, hasta: filtros.hasta + POR_PAGINA })} />
      )}
    </>
  );
}

function Cargando() {
  return (
    <>
      <Skeleton className="h-14 max-w-2xl rounded-full" />
      <Skeleton className="mt-6 h-9 w-60" />
      <Skeleton className="mt-4 mb-6 h-11 w-full max-w-sm" />
      <CuadriculaCargando cantidad={8} />
    </>
  );
}
