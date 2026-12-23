import { CameraIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BotonQuieroVender } from "@/components/boton-quiero-vender";
import { EstadoVacio } from "@/components/estado-vacio";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { exigirPerfil } from "@/lib/sesion";

export const metadata: Metadata = { title: "Vender" };

export default function Vender() {
  return (
    <div className="contenedor py-14 md:py-24">
      <Suspense fallback={<Cargando />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const perfil = await exigirPerfil("/vender", "vender");

  if (!perfil.vende_desde) {
    return (
      <EstadoVacio
        Icono={CameraIcon}
        titulo="Vende lo que ya no usas"
        accion={<BotonQuieroVender />}
      >
        <p>
          Es gratis y con esta misma cuenta. Tu nombre y tu distrito saldrán en lo que publiques.
        </p>
      </EstadoVacio>
    );
  }

  return (
    <EstadoVacio
      Icono={CameraIcon}
      titulo="Pronto vas a publicar desde aquí"
      accion={
        <Link href="/perfil" className={buttonVariants({ variant: "outline" })}>
          Ir a mi perfil
        </Link>
      }
    >
      <p>
        Ya tienes activada la opción de vender. Estamos terminando la pantalla para subir tus fotos
        y poner el precio.
      </p>
    </EstadoVacio>
  );
}

function Cargando() {
  return (
    <div role="status" aria-label="Cargando" className="mx-auto flex max-w-sm flex-col items-center">
      <Skeleton className="size-18 rounded-full" />
      <Skeleton className="mt-5 h-7 w-64" />
      <Skeleton className="mt-3 h-12 w-full" />
      <Skeleton className="mt-6 h-13 w-44 rounded-full" />
    </div>
  );
}
