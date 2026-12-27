import { HeartIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Cuadricula, CuadriculaCargando } from "@/components/cuadricula";
import { EstadoVacio } from "@/components/estado-vacio";
import { buttonVariants } from "@/components/ui/button";
import { obtenerFavoritos } from "@/lib/datos/publicaciones";
import { rutaEntrar } from "@/lib/rutas";
import { obtenerSesion } from "@/lib/sesion";

export const metadata: Metadata = { title: "Favoritos" };

export default function Favoritos() {
  return (
    <div className="contenedor pt-4 md:pt-10">
      <h1 className="text-3xl font-extrabold md:text-4xl">Favoritos</h1>
      <div className="mt-6 md:mt-8">
        <Suspense fallback={<CuadriculaCargando />}>
          <Guardadas />
        </Suspense>
      </div>
    </div>
  );
}

async function Guardadas() {
  if (!(await obtenerSesion())) {
    return (
      <EstadoVacio
        Icono={HeartIcon}
        nivel="h2"
        titulo="Aquí verás lo que guardes"
        className="py-8 md:py-14"
        accion={
          <Link
            href={rutaEntrar({ volver: "/favoritos", motivo: "guardar" })}
            className={buttonVariants()}
          >
            Entrar
          </Link>
        }
      >
        <p>Entra para guardar lo que te gusta y no perderlo de vista.</p>
      </EstadoVacio>
    );
  }

  const lista = await obtenerFavoritos();
  if (lista.length > 0) return <Cuadricula lista={lista} nivel="h2" primeras={4} />;
  return (
    <EstadoVacio
      Icono={HeartIcon}
      nivel="h2"
      titulo="Todavía no guardas nada"
      className="py-8 md:py-14"
      accion={
        <Link href="/buscar" className={buttonVariants({ variant: "outline" })}>
          Ver qué se vende
        </Link>
      }
    >
      <p>Cuando algo te guste, toca el corazón y lo encontrarás aquí. Solo tú lo ves.</p>
    </EstadoVacio>
  );
}
