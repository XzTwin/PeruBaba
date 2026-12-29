import type { Metadata } from "next";
import { Suspense } from "react";

import { BotonAtras } from "@/components/boton-atras";
import { FormularioPerfil } from "@/components/formulario-perfil";
import { Skeleton } from "@/components/ui/skeleton";
import { obtenerDistritos } from "@/lib/datos/distritos";
import { obtenerMiVerificacion } from "@/lib/datos/verificacion";
import { rutaInterna } from "@/lib/rutas";
import { exigirPerfil } from "@/lib/sesion";
import { urlFotoPerfil } from "@/lib/url-fotos";

export const metadata: Metadata = { title: "Editar perfil" };

type Props = PageProps<"/perfil/editar">;

export default function EditarPerfil({ searchParams }: Props) {
  return (
    <div className="contenedor max-w-xl pt-4 md:pt-12">
      <div className="mb-7 flex items-center gap-1">
        <BotonAtras href="/perfil" />
        <h1 className="text-3xl font-extrabold">Editar perfil</h1>
      </div>
      <Suspense fallback={<Cargando />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Contenido({ searchParams }: Pick<Props, "searchParams">) {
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
      nombreFijo={
        perfil.verificado_en
          ? "Ya lo comparamos con tu DNI. No se puede cambiar."
          : (await obtenerMiVerificacion())?.situacion === "pendiente"
            ? "No se puede cambiar mientras revisamos tu DNI."
            : undefined
      }
      volver={rutaInterna((await searchParams).volver, "/perfil")}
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
