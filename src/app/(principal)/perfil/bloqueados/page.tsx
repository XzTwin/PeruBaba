import { ProhibitIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BotonAtras } from "@/components/boton-atras";
import { EstadoVacio } from "@/components/estado-vacio";
import { FotoPerfil } from "@/components/foto-perfil";
import { BotonDesbloquear } from "@/components/seguridad/bloquear";
import { Skeleton } from "@/components/ui/skeleton";
import { obtenerBloqueados } from "@/lib/datos/perfiles";
import { rutaPerfilPublico } from "@/lib/rutas";
import { exigirPerfil } from "@/lib/sesion";
import { urlFotoPerfil } from "@/lib/url-fotos";

export const metadata: Metadata = { title: "Personas bloqueadas" };

export default function PaginaBloqueados() {
  return (
    <div className="contenedor max-w-xl pt-4 md:pt-12">
      <div className="flex items-center gap-1">
        <BotonAtras href="/perfil" />
        <h1 className="text-3xl leading-tight font-extrabold">Personas bloqueadas</h1>
      </div>
      <Suspense fallback={<Skeleton className="mt-6 h-40" />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  await exigirPerfil("/perfil/bloqueados", "perfil");
  const bloqueados = await obtenerBloqueados();
  if (bloqueados.length === 0) {
    return (
      <EstadoVacio
        Icono={ProhibitIcon}
        nivel="h2"
        titulo="No tienes a nadie bloqueado"
        className="py-12"
      >
        <p>Si alguien te molesta, puedes bloquearlo desde su perfil o desde el chat.</p>
      </EstadoVacio>
    );
  }

  return (
    <>
      <p className="mt-3">Ni ellas te pueden escribir, ni tú a ellas.</p>
      <ul className="mt-5 divide-y border-y">
        {bloqueados.map((persona) => (
          <li key={persona.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <Link
              href={rutaPerfilPublico(persona.codigo)}
              className="flex min-h-11 min-w-40 flex-1 items-center gap-3 font-semibold"
            >
              <FotoPerfil
                nombre={persona.nombre}
                url={urlFotoPerfil(persona.foto_path)}
                className="size-11 text-base"
              />
              <span className="min-w-0 wrap-anywhere">{persona.nombre}</span>
            </Link>
            <BotonDesbloquear persona={persona} />
          </li>
        ))}
      </ul>
    </>
  );
}
