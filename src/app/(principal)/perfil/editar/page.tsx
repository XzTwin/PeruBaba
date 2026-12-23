import type { Metadata } from "next";
import { Suspense } from "react";

import { BotonAtras } from "@/components/boton-atras";
import { FormularioPerfil } from "@/components/formulario-perfil";
import { Skeleton } from "@/components/ui/skeleton";
import { obtenerDistritos } from "@/lib/datos/distritos";
import { urlFotoPerfil } from "@/lib/datos/perfiles";
import { exigirPerfil } from "@/lib/sesion";

export const metadata: Metadata = { title: "Editar perfil" };

export default function EditarPerfil() {
  return (
    <div className="contenedor max-w-xl pt-4 md:pt-12">
      <div className="mb-7 flex items-center gap-1">
        <BotonAtras href="/perfil" />
        <h1 className="text-3xl font-extrabold">Editar perfil</h1>
      </div>
      <Suspense fallback={<Cargando />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const perfil = await exigirPerfil("/perfil/editar", "perfil");

  return (
    <FormularioPerfil
      // Al volver a entrar después de guardar, empieza con los datos nuevos.
      key={`${perfil.nombre}|${perfil.distrito.id}|${perfil.foto_path}`}
      modo="editar"
      usuarioId={perfil.id}
      distritos={await obtenerDistritos()}
      inicial={{
        nombre: perfil.nombre,
        distritoId: perfil.distrito.id,
        fotoUrl: urlFotoPerfil(perfil.foto_path),
      }}
      volver="/perfil"
    />
  );
}

function Cargando() {
  return (
    <div role="status" aria-label="Cargando">
      <Skeleton className="size-24 rounded-full" />
      <Skeleton className="mt-7 h-6 w-32" />
      <Skeleton className="mt-9 h-13.5" />
      <Skeleton className="mt-7 h-6 w-32" />
      <Skeleton className="mt-9 h-13.5" />
      <Skeleton className="mt-7 h-13 rounded-full" />
    </div>
  );
}
