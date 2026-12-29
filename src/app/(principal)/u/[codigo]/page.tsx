import { TagIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Aviso } from "@/components/aviso";
import { BotonCompartir } from "@/components/boton-compartir";
import { CabeceraPerfil, CabeceraPerfilCargando } from "@/components/cabecera-perfil";
import { Cuadricula, CuadriculaCargando } from "@/components/cuadricula";
import { EstadoVacio } from "@/components/estado-vacio";
import { Resenas } from "@/components/resenas";
import { OpcionesPersona } from "@/components/seguridad/opciones-persona";
import { buttonVariants } from "@/components/ui/button";
import { laBloquee, obtenerPerfilPublico, type Perfil } from "@/lib/datos/perfiles";
import { obtenerPublicacionesDe } from "@/lib/datos/publicaciones";
import { obtenerResenasDe } from "@/lib/datos/ventas";
import { MARCA } from "@/lib/marca";
import { rutaPerfilPublico } from "@/lib/rutas";
import { obtenerMiPerfil, obtenerSesion } from "@/lib/sesion";
import { urlFotoPerfil } from "@/lib/url-fotos";

type Props = PageProps<"/u/[codigo]">;

/** Evita consultar la base por enlaces que no pueden existir. */
async function buscarPerfil(params: Props["params"]) {
  const { codigo } = await params;
  return /^[2-9a-z]{8}$/.test(codigo) ? obtenerPerfilPublico(codigo) : null;
}

/** Lo que se ve al pegar el enlace en WhatsApp. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const perfil = await buscarPerfil(params);
  if (!perfil) return { title: "No encontramos este perfil", robots: { index: false } };

  const titulo = `${perfil.nombre} en ${MARCA.nombre}`;
  const descripcion = [
    perfil.distrito.nombre,
    perfil.resenas_promedio !== null &&
      `${perfil.resenas_promedio.toFixed(1)} ★ (${perfil.resenas_total})`,
    perfil.verificado_en && "Identidad verificada",
  ]
    .filter(Boolean)
    .join(" · ");
  const foto = urlFotoPerfil(perfil.foto_path);

  return {
    title: { absolute: titulo },
    description: descripcion,
    // Una persona no tiene por qué salir en Google con su nombre y su distrito.
    robots: { index: false },
    openGraph: {
      type: "profile",
      siteName: MARCA.nombre,
      locale: "es_PE",
      title: titulo,
      description: descripcion,
      url: rutaPerfilPublico(perfil.codigo),
      images: foto ? [{ url: foto, width: 320, height: 320 }] : ["/opengraph-image.jpg"],
    },
  };
}

export default function PerfilPublico({ params }: Props) {
  return (
    <div className="contenedor max-w-3xl pt-6 md:pt-12">
      <Suspense fallback={<CabeceraPerfilCargando />}>
        <Contenido params={params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: Pick<Props, "params">) {
  const perfil = await buscarPerfil(params);
  if (!perfil) notFound();
  const primerNombre = perfil.nombre.split(" ")[0];

  return (
    <>
      <Suspense>
        <AvisoEsTuPerfil id={perfil.id} />
      </Suspense>

      <CabeceraPerfil perfil={perfil} sinResenas="Todavía no tiene reseñas">
        <BotonCompartir
          ruta={rutaPerfilPublico(perfil.codigo)}
          titulo={`${perfil.nombre} en ${MARCA.nombre}`}
        />
        <Suspense>
          <Opciones perfil={perfil} />
        </Suspense>
      </CabeceraPerfil>

      {perfil.suspendido_en ? (
        <Aviso tipo="error" className="mt-8">
          <p className="font-bold">Suspendimos esta cuenta</p>
          <p>No le pagues ni le entregues nada.</p>
        </Aviso>
      ) : (
        <Aviso className="mt-8">
          Si van a verse, reúnanse en un lugar público y revisa el producto antes de pagar.
        </Aviso>
      )}

      {perfil.resenas_total > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-2xl font-bold">Reseñas</h2>
          <Resenas lista={await obtenerResenasDe(perfil)} total={perfil.resenas_total} />
        </section>
      )}

      {!perfil.suspendido_en && (
        <section className="mt-10">
          <h2 className="mb-5 text-2xl font-bold">Publicaciones de {primerNombre}</h2>
          <Suspense fallback={<CuadriculaCargando angosta />}>
            <Publicaciones vendedorId={perfil.id} primerNombre={primerNombre} />
          </Suspense>
        </section>
      )}
    </>
  );
}

/** Reportar o bloquear. En el perfil propio no tiene sentido. */
async function Opciones({ perfil: { id, codigo, nombre } }: { perfil: Perfil }) {
  if ((await obtenerSesion())?.id === id) return null;
  const conCuenta = (await obtenerMiPerfil()) !== null;
  return (
    <OpcionesPersona
      persona={{ id, nombre, bloqueada: conCuenta && (await laBloquee(id)) }}
      conCuenta={conCuenta}
      ruta={rutaPerfilPublico(codigo)}
    />
  );
}

async function Publicaciones({
  vendedorId,
  primerNombre,
}: {
  vendedorId: string;
  primerNombre: string;
}) {
  const lista = await obtenerPublicacionesDe(vendedorId);
  if (lista.length > 0) return <Cuadricula lista={lista} primeras={4} angosta />;

  return (
    <EstadoVacio
      Icono={TagIcon}
      nivel="h3"
      titulo="Nada en venta por ahora"
      className="py-6"
      accion={
        <Link href="/buscar" className={buttonVariants({ variant: "outline" })}>
          Ver qué venden otros
        </Link>
      }
    >
      <p>Cuando {primerNombre} publique algo, aparecerá aquí.</p>
    </EstadoVacio>
  );
}

async function AvisoEsTuPerfil({ id }: { id: string }) {
  if ((await obtenerSesion())?.id !== id) return null;

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 rounded-lg bg-secondary px-4 py-2">
      <p className="py-1.5">Así ven tu perfil los demás.</p>
      <Link
        href="/perfil/editar"
        className="flex min-h-11 items-center font-bold text-marca-texto underline underline-offset-4"
      >
        Editar
      </Link>
    </div>
  );
}
