import { ChatCircleDotsIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EstadoVacio } from "@/components/estado-vacio";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { rutaEntrar } from "@/lib/rutas";
import { obtenerSesion } from "@/lib/sesion";

export const metadata: Metadata = { title: "Mensajes" };

export default function Mensajes() {
  return (
    <div className="contenedor max-w-3xl pt-4 pb-14 md:pt-10">
      <h1 className="text-3xl font-extrabold md:text-4xl">Mensajes</h1>
      <div className="py-12 md:py-20">
        <Suspense fallback={<Cargando />}>
          <Conversaciones />
        </Suspense>
      </div>
    </div>
  );
}

async function Conversaciones() {
  if (!(await obtenerSesion())) {
    return (
      <EstadoVacio
        Icono={ChatCircleDotsIcon}
        nivel="h2"
        titulo="Aquí verás tus conversaciones"
        accion={
          <Link
            href={rutaEntrar({ volver: "/mensajes", motivo: "mensajes" })}
            className={buttonVariants()}
          >
            Entrar
          </Link>
        }
      >
        <p>Entra para escribirle a quien vende y responder a quien quiere comprarte.</p>
      </EstadoVacio>
    );
  }

  return (
    <EstadoVacio
      Icono={ChatCircleDotsIcon}
      nivel="h2"
      titulo="Todavía no tienes mensajes"
      accion={
        <Link href="/buscar" className={buttonVariants({ variant: "outline" })}>
          Ver qué se vende
        </Link>
      }
    >
      <p>Cuando le escribas a alguien, o alguien te escriba, la conversación aparecerá aquí.</p>
    </EstadoVacio>
  );
}

function Cargando() {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center">
      <Skeleton className="size-18 rounded-full" />
      <Skeleton className="mt-5 h-7 w-64" />
      <Skeleton className="mt-3 h-12 w-full" />
    </div>
  );
}
