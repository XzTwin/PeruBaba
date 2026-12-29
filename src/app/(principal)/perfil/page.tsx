import {
  BellIcon,
  CaretRightIcon,
  EyeIcon,
  HandshakeIcon,
  HeartIcon,
  PencilSimpleIcon,
  ProhibitIcon,
  SealCheckIcon,
  TagIcon,
  UserCircleIcon,
  WrenchIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Aviso } from "@/components/aviso";
import { BotonCompartir } from "@/components/boton-compartir";
import { BotonSalir } from "@/components/boton-salir";
import { CabeceraPerfil, CabeceraPerfilCargando } from "@/components/cabecera-perfil";
import { Cuadricula, CuadriculaCargando } from "@/components/cuadricula";
import { EstadoVacio } from "@/components/estado-vacio";
import { Pendiente } from "@/components/pendiente";
import { PedirRevision } from "@/components/seguridad/pedir-revision";
import { buttonVariants } from "@/components/ui/button";
import { hayAvisos } from "@/lib/avisos/entorno";
import { contarPendientes, soyAdministrador } from "@/lib/datos/administrar";
import { contarBloqueados, obtenerMotivoDeSuspension } from "@/lib/datos/perfiles";
import { obtenerMisPublicaciones } from "@/lib/datos/publicaciones";
import { leToca, obtenerMisVentas } from "@/lib/datos/ventas";
import { obtenerMiVerificacion } from "@/lib/datos/verificacion";
import { MARCA } from "@/lib/marca";
import { rutaEntrar, rutaPerfilPublico } from "@/lib/rutas";
import { exigirPerfil, obtenerSesion } from "@/lib/sesion";
import { hayVerificacion } from "@/lib/verificar";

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

  const [perfil, bloqueados] = await Promise.all([exigirPerfil("/perfil"), contarBloqueados()]);
  const rutaPublica = rutaPerfilPublico(perfil.codigo);
  const suspendida = perfil.suspendido_en !== null;

  return (
    <>
      {suspendida && (
        <Aviso tipo="error" className="mb-8">
          <h2 className="text-xl font-bold">Suspendimos tu cuenta</h2>
          <p className="mt-1 wrap-anywhere">{await obtenerMotivoDeSuspension()}</p>
          <p className="mt-2">No puedes publicar ni escribir mensajes.</p>
          <PedirRevision />
        </Aviso>
      )}
      <CabeceraPerfil perfil={perfil} sinResenas="Todavía no tienes reseñas">
        {!suspendida && (
          <>
            <Link
              href="/perfil/editar"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <PencilSimpleIcon aria-hidden weight="bold" />
              Editar
            </Link>
            <BotonCompartir ruta={rutaPublica} titulo={`${perfil.nombre} en ${MARCA.nombre}`} />
          </>
        )}
      </CabeceraPerfil>

      <section className="mt-8">
        <h2 className="sr-only">Tu cuenta</h2>
        <Suspense>
          <ParaAdministradores />
        </Suspense>
        <ul className="divide-y border-y">
          {[
            {
              href: "/perfil/ventas",
              texto: "Ventas, compras y reseñas",
              Icono: HandshakeIcon,
              extra: (
                <Suspense>
                  <PorHacer />
                </Suspense>
              ),
            },
            { href: "/favoritos", texto: "Mis favoritos", Icono: HeartIcon },
            { href: rutaPublica, texto: "Ver mi perfil público", Icono: EyeIcon },
            ...(hayVerificacion() && !perfil.verificado_en && !suspendida
              ? [
                  {
                    href: "/perfil/verificacion",
                    texto: "Verificar mi identidad",
                    Icono: SealCheckIcon,
                    extra: (
                      <Suspense>
                        <EnQueVaMiDni />
                      </Suspense>
                    ),
                  },
                ]
              : []),
            ...(hayAvisos()
              ? [{ href: "/perfil/avisos", texto: "Avisos", Icono: BellIcon }]
              : []),
            ...(bloqueados > 0
              ? [{ href: "/perfil/bloqueados", texto: "Personas bloqueadas", Icono: ProhibitIcon }]
              : []),
          ].map(({ href, texto, Icono, extra }) => (
            <li key={href}>
              <Link href={href} className="flex min-h-14 items-center gap-3 py-2 font-semibold">
                <Icono aria-hidden className="size-6 text-muted-foreground" />
                <span className="flex-1">{texto}</span>
                {extra}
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
          <MisPublicaciones usuarioId={perfil.id} puedeVender={!suspendida} />
        </Suspense>
      </section>

      <section className="mt-12 border-t">
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <p className="text-sm text-muted-foreground">
            Entraste con <span className="wrap-anywhere">{sesion.correo}</span>
          </p>
          <BotonSalir />
        </div>
        <Link
          href="/perfil/cuenta"
          className={buttonVariants({ variant: "link", size: "texto", className: "text-muted-foreground" })}
        >
          Borrar mi cuenta
        </Link>
      </section>
    </>
  );
}

/** Nadie más se entera de que esto existe. */
async function ParaAdministradores() {
  if (!(await soyAdministrador())) return null;
  const { verificaciones, reportes, reclamos } = await contarPendientes();
  const cuantos = verificaciones + reportes + reclamos;
  return (
    <Link
      href="/admin"
      className="mb-6 flex min-h-14 items-center gap-3 rounded-xl bg-secondary px-4 font-semibold hover:bg-border"
    >
      <WrenchIcon aria-hidden className="size-6 text-muted-foreground" />
      <span className="flex-1">Administrar</span>
      {cuantos > 0 && <Pendiente>{cuantos} por revisar</Pendiente>}
      <CaretRightIcon aria-hidden weight="bold" className="size-4.5 text-muted-foreground" />
    </Link>
  );
}

/** Compras por confirmar y reseñas por dejar. */
async function PorHacer() {
  const cuantas = (await obtenerMisVentas()).filter(leToca).length;
  return cuantas > 0 && <Pendiente>{cuantas} por hacer</Pendiente>;
}

async function EnQueVaMiDni() {
  const situacion = (await obtenerMiVerificacion())?.situacion;
  if (situacion === "pendiente") {
    return <span className="text-sm text-muted-foreground">En revisión</span>;
  }
  return situacion === "rechazada" && <Pendiente>Intenta otra vez</Pendiente>;
}

async function MisPublicaciones({
  usuarioId,
  puedeVender,
}: {
  usuarioId: string;
  puedeVender: boolean;
}) {
  const lista = await obtenerMisPublicaciones(usuarioId);
  if (lista.length > 0) return <Cuadricula lista={lista} primeras={4} angosta />;
  if (!puedeVender) return <p className="text-muted-foreground">No tienes publicaciones.</p>;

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
