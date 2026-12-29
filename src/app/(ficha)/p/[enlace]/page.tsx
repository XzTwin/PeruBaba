import { CaretRightIcon, MapPinIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";

import { Aviso } from "@/components/aviso";
import { Cuadricula } from "@/components/cuadricula";
import { EtiquetaPrecio } from "@/components/etiqueta-precio";
import { FotoPerfil } from "@/components/foto-perfil";
import { OfrecerAvisos } from "@/components/ofrecer-avisos";
import { ResumenResenas } from "@/components/resumen-resenas";
import { BotonReportar } from "@/components/seguridad/opciones-persona";
import { SelloVerificado } from "@/components/sello-verificado";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { datosDeTarjeta, describirDatos, nombresDe } from "@/lib/atributos";
import { clavesDePush } from "@/lib/avisos/entorno";
import { rutaParecidas } from "@/lib/busqueda";
import { atributoTipo } from "@/lib/categorias";
import { CHECA_TU_IMEI, esCelular } from "@/lib/celulares";
import { obtenerCategorias } from "@/lib/datos/categorias";
import { obtenerCodigoDeConversacion } from "@/lib/datos/mensajes";
import { laBloquee } from "@/lib/datos/perfiles";
import {
  esFavorita,
  obtenerMiPublicacion,
  obtenerPublicacion,
  obtenerPublicacionesDe,
  type Publicacion,
} from "@/lib/datos/publicaciones";
import { obtenerMisVentas } from "@/lib/datos/ventas";
import { buscarEstado } from "@/lib/estados";
import { describirRespuesta, formatearPrecio } from "@/lib/formato";
import { MARCA } from "@/lib/marca";
import { leerCodigo, rutaPerfilPublico, rutaPublicacion } from "@/lib/rutas";
import { obtenerMiPerfil, obtenerSesion } from "@/lib/sesion";
import { urlFotoPerfil } from "@/lib/url-fotos";

import { AccionesComprador } from "./acciones-comprador";
import { Galeria } from "./galeria";
import { PanelPropio } from "./panel-propio";

type Props = PageProps<"/p/[enlace]">;

/** En pausa o retirada, solo la encuentra su dueño. */
const buscar = cache(async (enlace: string) => {
  const codigo = leerCodigo(enlace);
  return codigo && ((await obtenerPublicacion(codigo)) ?? (await obtenerMiPublicacion(codigo)));
});

const obtenerCategoriaDe = async ({ categoria }: Publicacion) =>
  (await obtenerCategorias()).find(({ id }) => id === categoria.id)!;

/** Lo que se ve al pegar el enlace en WhatsApp. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const publicacion = await buscar((await params).enlace);
  if (!publicacion) return { title: "Publicación no disponible", robots: { index: false } };

  const { titulo, centimos, atributos, estado, descripcion, situacion, vendedor, fotos } =
    publicacion;
  const pedidos = (await obtenerCategoriaDe(publicacion)).atributos;
  const vendida = situacion === "vendida";
  const encabezado = vendida ? `Vendido: ${titulo}` : `${titulo} por ${formatearPrecio(centimos)}`;
  const resumen = [
    `${[...datosDeTarjeta(pedidos, atributos), buscarEstado(estado).nombre].join(". ")}, en ${vendedor.distrito.nombre}.`,
    descripcion?.replace(/\s+/g, " "),
  ].join(" ");
  const corto = resumen.length > 150 ? `${resumen.slice(0, 147).trimEnd()}…` : resumen;
  const ruta = rutaPublicacion(publicacion);
  const [{ grande, ancho, alto }] = fotos;

  return {
    title: { absolute: `${encabezado} · ${MARCA.nombre}` },
    description: corto,
    alternates: { canonical: ruta },
    robots: situacion === "activa" ? undefined : { index: false },
    openGraph: {
      type: "website",
      siteName: MARCA.nombre,
      locale: "es_PE",
      title: encabezado,
      description: corto,
      url: ruta,
      images: [{ url: grande, width: ancho, height: alto, alt: titulo, type: "image/jpeg" }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default function PaginaPublicacion({ params }: Props) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: Pick<Props, "params">) {
  const publicacion = await buscar((await params).enlace);
  if (!publicacion) notFound();

  const { titulo, centimos, estado, detalle, descripcion, situacion, hace } = publicacion;
  const { vendedor, atributos, fotos } = publicacion;
  const { nombre: nombreEstado, frase } = buscarEstado(estado);
  const categoria = await obtenerCategoriaDe(publicacion);
  const datos = describirDatos(categoria.atributos, atributos);
  const tipo = atributoTipo(categoria);
  const [parecidas = categoria.nombre] = tipo ? nombresDe(tipo, atributos) : [];

  return (
    <article className="md:contenedor md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:items-start md:gap-x-12 md:pt-8">
      <Galeria fotos={fotos} titulo={titulo} situacion={situacion} ruta={rutaPublicacion(publicacion)} />

      <div className="contenedor md:px-0">
        {/* Un precio largo no tapa el contador de fotos, que está a su derecha. */}
        <EtiquetaPrecio
          centimos={centimos}
          className="relative z-10 -mt-[calc(var(--alto)*0.69)] -ml-4 pl-4 [--etiqueta-cabe:calc(100cqi-5.5rem)] [--etiqueta:3.25rem] md:mt-0 md:ml-0 md:pl-5 md:[--etiqueta-fondo:var(--secondary)]"
        />
        <h1 className="mt-1.5 text-[1.75rem] leading-tight font-extrabold wrap-anywhere md:mt-4 md:text-4xl">
          {titulo}
        </h1>
        <p className="mt-2 flex gap-x-1.5 text-muted-foreground">
          <MapPinIcon aria-hidden className="mt-[0.2em] size-5 shrink-0" />
          <span>
            {vendedor.distrito.nombre} · Publicado {hace}
          </span>
        </p>

        <Suspense fallback={<Skeleton className="mt-6 hidden h-13 md:block" />}>
          <Acciones publicacion={publicacion} />
        </Suspense>

        <section className="mt-7 border-t pt-6">
          {datos.length > 0 && (
            <dl className="mb-6 grid grid-cols-2 gap-x-6 gap-y-3.5">
              {datos.map(({ nombre, valor }) => (
                <div key={nombre}>
                  <dt className="text-sm text-muted-foreground">{nombre}</dt>
                  <dd className="font-heading text-lg leading-snug font-bold wrap-anywhere">{valor}</dd>
                </div>
              ))}
            </dl>
          )}
          <h2 className="text-xl font-bold">{nombreEstado}</h2>
          {detalle ? (
            <p className="mt-2 rounded-lg bg-aviso px-4 py-3.5 text-aviso-tinta wrap-anywhere">
              {detalle}
            </p>
          ) : (
            <p className="mt-1 text-muted-foreground">{frase}</p>
          )}
          {descripcion && (
            <p className="mt-5 whitespace-pre-line wrap-anywhere">{descripcion}</p>
          )}
          <Link
            href={rutaParecidas(categoria, atributos)}
            className="mt-3 inline-flex min-h-11 items-center gap-1 font-semibold text-marca-texto underline underline-offset-4"
          >
            Ver más en {parecidas}
          </Link>
        </section>

        <Vendedor vendedor={vendedor} />

        <Aviso className="mt-7">
          <p className="font-bold">Compra con calma</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            <li>Reúnanse de día en un lugar público, con gente.</li>
            <li>Revisa el producto antes de pagar.</li>
            <li>No adelantes dinero, ni para «separarlo».</li>
            {esCelular(titulo) && (
              <li>
                Pide ver su IMEI, marcando *#06#, y revisa en{" "}
                <a
                  href={CHECA_TU_IMEI}
                  target="_blank"
                  rel="noopener"
                  className="font-semibold underline underline-offset-4"
                >
                  Checa tu IMEI
                </a>{" "}
                que no sea robado.
              </li>
            )}
          </ul>
          <Link
            href="/consejos"
            className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
          >
            Más consejos
          </Link>
        </Aviso>
        <Suspense>
          <ReportarPublicacion publicacion={publicacion} />
        </Suspense>
      </div>

      <Suspense>
        <MasDe vendedor={vendedor} excepto={publicacion.codigo} />
      </Suspense>
    </article>
  );
}

async function Acciones({ publicacion }: { publicacion: Publicacion }) {
  const { id, codigo, titulo, centimos, atributos, situacion, vendedor } = publicacion;
  const ruta = rutaPublicacion(publicacion);
  const sesion = await obtenerSesion();
  if (sesion?.id === vendedor.id) {
    const claves = clavesDePush();
    const venta =
      situacion === "vendida" &&
      (await obtenerMisVentas()).find(
        ({ soyVendedor, publicacion: suya }) => soyVendedor && suya?.codigo === codigo,
      );
    return (
      <>
        <PanelPropio
          codigo={codigo}
          ruta={ruta}
          situacion={situacion}
          motivo={publicacion.motivo_retiro}
          venta={
            venta
              ? {
                  id: venta.id,
                  situacion: venta.situacion,
                  persona: venta.persona.nombre,
                  resenada: venta.miResena !== null,
                }
              : null
          }
          titulo={titulo}
          centimos={centimos}
        />
        {claves && situacion === "activa" && (
          <OfrecerAvisos clave={claves.publica} className="mt-3 rounded-2xl border p-5">
            ¿Te avisamos cuando te escriban?
          </OfrecerAvisos>
        )}
      </>
    );
  }
  if (situacion === "vendida") {
    return (
      <div className="mt-6">
        <Link
          href={rutaParecidas(await obtenerCategoriaDe(publicacion), atributos)}
          className={buttonVariants()}
        >
          Ver cosas parecidas
        </Link>
      </div>
    );
  }
  const [perfil, guardada, conversacion] = await Promise.all([
    obtenerMiPerfil(),
    esFavorita(id),
    obtenerCodigoDeConversacion(id),
  ]);
  return (
    <AccionesComprador
      publicacionId={id}
      ruta={ruta}
      vendedor={vendedor.nombre.split(" ")[0]}
      conCuenta={perfil !== null}
      guardada={guardada}
      conversacion={conversacion}
    />
  );
}

async function ReportarPublicacion({ publicacion }: { publicacion: Publicacion }) {
  const { id, nombre } = publicacion.vendedor;
  if ((await obtenerSesion())?.id === id) return null;
  const conCuenta = (await obtenerMiPerfil()) !== null;
  return (
    <div className="mt-4">
      <BotonReportar
        tipo="publicacion"
        objeto={publicacion.id}
        persona={{ id, nombre, bloqueada: conCuenta && (await laBloquee(id)) }}
        conCuenta={conCuenta}
        ruta={rutaPublicacion(publicacion)}
      >
        Reportar esta publicación
      </BotonReportar>
    </div>
  );
}

// Google puede mostrar el producto, pero no el nombre de una persona en su resumen.
function Vendedor({ vendedor }: Pick<Publicacion, "vendedor">) {
  const respuesta = describirRespuesta(vendedor.respuesta_minutos);
  return (
    <section data-nosnippet className="mt-7 border-t pt-6">
      <h2 className="text-xl font-bold">Quién vende</h2>
      <Link
        href={rutaPerfilPublico(vendedor.codigo)}
        className="-mx-3 mt-2 flex items-center gap-4 rounded-lg px-3 py-2.5 hover:bg-secondary"
      >
        <FotoPerfil
          nombre={vendedor.nombre}
          url={urlFotoPerfil(vendedor.foto_path)}
          className="size-16 text-2xl"
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-heading text-lg font-bold wrap-anywhere">{vendedor.nombre}</span>
            {vendedor.verificado_en && <SelloVerificado />}
          </span>
          <ResumenResenas
            promedio={vendedor.resenas_promedio}
            total={vendedor.resenas_total}
            vacio="Todavía no tiene reseñas"
          />
          {respuesta && <span className="block text-sm text-muted-foreground">{respuesta}</span>}
        </span>
        <CaretRightIcon aria-hidden weight="bold" className="size-5 shrink-0 text-muted-foreground" />
      </Link>
    </section>
  );
}

async function MasDe({ vendedor, excepto }: Pick<Publicacion, "vendedor"> & { excepto: string }) {
  const otras = (await obtenerPublicacionesDe(vendedor.id)).filter(
    ({ codigo, situacion }) => codigo !== excepto && situacion === "activa",
  );
  if (otras.length === 0) return null;

  return (
    <section className="contenedor mt-12 md:col-span-2 md:px-0">
      <h2 className="mb-5 text-2xl font-bold">
        {vendedor.nombre.split(" ")[0]} también vende
      </h2>
      <Cuadricula lista={otras.slice(0, 4)} nivel="h3" />
    </section>
  );
}

function Cargando() {
  return (
    <div
      role="status"
      aria-label="Cargando"
      className="md:contenedor md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-x-12 md:pt-8"
    >
      <Skeleton className="aspect-[4/5] rounded-none md:aspect-square md:rounded-2xl" />
      <div className="contenedor pt-5 md:px-0 md:pt-0">
        <Skeleton className="h-11 w-36" />
        <Skeleton className="mt-4 h-9 w-4/5" />
        <Skeleton className="mt-3 h-6 w-3/5" />
        <Skeleton className="mt-9 h-32" />
      </div>
    </div>
  );
}
