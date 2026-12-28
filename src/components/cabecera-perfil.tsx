import { ClockIcon, MapPinIcon } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";

import type { Perfil } from "@/lib/datos/perfiles";
import { describirRespuesta, formatearMes } from "@/lib/formato";
import { MARCA } from "@/lib/marca";
import { urlFotoPerfil } from "@/lib/url-fotos";

import { FotoPerfil } from "./foto-perfil";
import { ResumenResenas } from "./resumen-resenas";
import { SelloVerificado } from "./sello-verificado";
import { Skeleton } from "./ui/skeleton";

/** Lo que cualquiera ve de una persona. Igual en su perfil propio y en el público. */
export function CabeceraPerfil({
  perfil,
  sinResenas,
  children,
}: {
  perfil: Perfil;
  sinResenas: string;
  children?: ReactNode;
}) {
  const respuesta = describirRespuesta(perfil.respuesta_minutos);
  const { nombre: distrito, provincia } = perfil.distrito;

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:gap-7">
      <FotoPerfil
        nombre={perfil.nombre}
        url={urlFotoPerfil(perfil.foto_path)}
        className="size-24 text-4xl sm:size-32 sm:text-5xl"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-3xl leading-tight font-extrabold wrap-anywhere md:text-4xl">
            {perfil.nombre}
          </h1>
          {perfil.verificado_en && <SelloVerificado />}
        </div>
        <div className="mt-2 space-y-1.5">
          <ResumenResenas
            promedio={perfil.resenas_promedio}
            total={perfil.resenas_total}
            vacio={sinResenas}
          />
          <p className="flex items-center gap-1.5">
            <MapPinIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            {distrito.includes(provincia) ? distrito : `${distrito}, ${provincia}`}
          </p>
          {respuesta && (
            <p className="flex items-center gap-1.5">
              <ClockIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
              {respuesta}
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            En {MARCA.nombre} desde {formatearMes(perfil.creado_en)}
          </p>
        </div>
        {children && <div className="mt-5 flex flex-wrap items-center gap-3">{children}</div>}
      </div>
    </div>
  );
}

export function CabeceraPerfilCargando() {
  return (
    <div role="status" aria-label="Cargando" className="flex flex-col gap-5 sm:flex-row sm:gap-7">
      <Skeleton className="size-24 rounded-full sm:size-32" />
      <div className="flex-1">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="mt-3 h-5 w-36" />
        <Skeleton className="mt-2.5 h-5 w-44" />
        <Skeleton className="mt-2.5 h-5 w-52" />
      </div>
    </div>
  );
}
