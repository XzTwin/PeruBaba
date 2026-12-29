import { PlusIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { clavesDePush } from "@/lib/avisos/entorno";
import { rutaEntrar } from "@/lib/rutas";
import { obtenerMiPerfil, obtenerSesion } from "@/lib/sesion";
import { urlFotoPerfil } from "@/lib/url-fotos";
import { cn } from "@/lib/utils";

import { AvisosAlDia } from "./avisos-al-dia";
import { ContadorSinLeer } from "./contador-sin-leer";
import { FotoPerfil } from "./foto-perfil";
import { Logo } from "./logo";

const enlace =
  "hidden h-11 items-center rounded-full px-4 font-semibold whitespace-nowrap hover:bg-secondary md:flex";

export function Cabecera() {
  return (
    <header className="bg-background md:sticky md:top-0 md:z-40 md:border-b print:hidden">
      <div className="contenedor flex h-15 items-center gap-1 md:h-18">
        <Link href="/" className="mr-auto flex min-h-11 items-center rounded-lg">
          <Logo className="md:text-[1.875rem]" />
        </Link>
        <Link href="/buscar" className={enlace}>
          Buscar
        </Link>
        <Link href="/ropa" className={cn(enlace, "md:max-lg:hidden")}>
          Ropa y moda
        </Link>
        <Link href="/favoritos" className={enlace}>
          Favoritos
        </Link>
        <Link href="/mensajes" className={cn(enlace, "gap-2")}>
          Mensajes
          <ContadorSinLeer />
        </Link>
        <Suspense fallback={<Skeleton className="h-11 w-24 rounded-full" />}>
          <AccesoCuenta />
        </Suspense>
        <Link
          href="/vender"
          className={cn(buttonVariants({ size: "sm" }), "ml-2 hidden md:flex")}
        >
          <PlusIcon aria-hidden weight="bold" />
          Vender
        </Link>
      </div>
    </header>
  );
}

async function AccesoCuenta() {
  // Si Supabase no responde, la cabecera sigue en su sitio y el error lo explica la página.
  const sesion = await obtenerSesion().catch(() => undefined);
  if (sesion === null) {
    return (
      <Link href={rutaEntrar()} className={buttonVariants({ variant: "outline", size: "sm" })}>
        Entrar
      </Link>
    );
  }

  // En el celular ya está "Perfil" en la barra de abajo.
  const perfil = await obtenerMiPerfil().catch(() => null);
  const claves = clavesDePush();
  return (
    <>
      <Link href="/perfil" className={cn(enlace, "gap-2.5 pl-1.5")}>
        {perfil && (
          <FotoPerfil
            nombre={perfil.nombre}
            url={urlFotoPerfil(perfil.foto_path)}
            className="size-8 text-sm"
          />
        )}
        Mi perfil
      </Link>
      {perfil && claves && <AvisosAlDia persona={perfil.id} clave={claves.publica} />}
    </>
  );
}
