import {
  BellIcon,
  CaretRightIcon,
  EyeIcon,
  HeartIcon,
  PencilSimpleIcon,
  TagIcon,
  UserCircleIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BotonCompartir } from "@/components/boton-compartir";
import { BotonSalir } from "@/components/boton-salir";
import { CabeceraPerfil, CabeceraPerfilCargando } from "@/components/cabecera-perfil";
import { Cuadricula, CuadriculaCargando } from "@/components/cuadricula";
import { EstadoVacio } from "@/components/estado-vacio";
import { buttonVariants } from "@/components/ui/button";
import { hayAvisos } from "@/lib/avisos/entorno";
import { obtenerMisPublicaciones } from "@/lib/datos/publicaciones";
import { MARCA } from "@/lib/marca";
import { rutaEntrar, rutaPerfilPublico } from "@/lib/rutas";
import { exigirPerfil, obtenerSesion } from "@/lib/sesion";

export const metadata: Metadata = { title: "Mi perfil" };

export default function MiPerfil() {
  return (
    <div className="contenedor max-w-3xl pt-6 md:pt-12">
      <Suspense fallback={<CabeceraPerfilCargando />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const sesion = await obtenerSesion();
  if (!sesion) {
    return (
      <EstadoVacio
        Icono={UserCircleIcon}
        titulo="Aquí estará tu perfil"
        className="py-10 md:py-16"
        accion={
          <Link
            href={rutaEntrar({ volver: "/perfil", motivo: "perfil" })}
            className={buttonVariants()}
          >
            Entrar o crear mi cuenta
          </Link>
        }
      >
        <p>Con una sola cuenta compras y vendes. Es gratis.</p>
      </EstadoVacio>
    );
  }

  const perfil = await exigirPerfil("/perfil");
  const rutaPublica = rutaPerfilPublico(perfil.codigo);

  return (
    <>
      <CabeceraPerfil perfil={perfil} sinResenas="Todavía no tienes reseñas">
        <Link
          href="/perfil/editar"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <PencilSimpleIcon aria-hidden weight="bold" />
          Editar
        </Link>
        <BotonCompartir ruta={rutaPublica} titulo={`${perfil.nombre} en ${MARCA.nombre}`} />
      </CabeceraPerfil>

      <section className="mt-8">
        <h2 className="sr-only">Tu cuenta</h2>
        <ul className="divide-y border-y">
          {[
            { href: "/favoritos", texto: "Mis favoritos", Icono: HeartIcon },
            { href: rutaPublica, texto: "Ver mi perfil público", Icono: EyeIcon },
            ...(hayAvisos()
              ? [{ href: "/perfil/avisos", texto: "Avisos", Icono: BellIcon }]
              : []),
          ].map(({ href, texto, Icono }) => (
            <li key={href}>
              <Link href={href} className="flex min-h-14 items-center gap-3 font-semibold">
                <Icono aria-hidden className="size-6 text-muted-foreground" />
                <span className="flex-1">{texto}</span>
                <CaretRightIcon
                  aria-hidden
                  weight="bold"
                  className="size-4.5 text-muted-foreground"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="mb-5 text-2xl font-bold">Mis publicaciones</h2>
        <Suspense fallback={<CuadriculaCargando angosta />}>
          <MisPublicaciones usuarioId={perfil.id} />
        </Suspense>
      </section>

      <section className="mt-12 border-t">
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <p className="text-sm text-muted-foreground">
            Entraste con <span className="wrap-anywhere">{sesion.correo}</span>
          </p>
          <BotonSalir />
        </div>
      </section>
    </>
  );
}

async function MisPublicaciones({ usuarioId }: { usuarioId: string }) {
  const lista = await obtenerMisPublicaciones(usuarioId);
  if (lista.length > 0) return <Cuadricula lista={lista} primeras={4} angosta />;

  return (
    <EstadoVacio
      Icono={TagIcon}
      nivel="h3"
      titulo="¿Tienes algo que ya no usas?"
      className="py-6"
      accion={
        <Link href="/vender" className={buttonVariants()}>
          Vender algo
        </Link>
      }
    >
      <p>Toma unas fotos y ponle precio. Vendes con esta misma cuenta, sin trámites.</p>
    </EstadoVacio>
  );
}
