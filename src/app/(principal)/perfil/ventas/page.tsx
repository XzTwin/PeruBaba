import { HandshakeIcon, TagIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { BotonAtras } from "@/components/boton-atras";
import { EstadoVacio } from "@/components/estado-vacio";
import { Estrellas } from "@/components/estrellas";
import { BotonReportar } from "@/components/seguridad/opciones-persona";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmarCompra } from "@/components/ventas/confirmar-compra";
import { DejarResena } from "@/components/ventas/dejar-resena";
import { leToca, obtenerMisVentas, type Venta } from "@/lib/datos/ventas";
import { formatearPrecio } from "@/lib/formato";
import { rutaConversacion, rutaPerfilPublico } from "@/lib/rutas";
import { exigirPerfil } from "@/lib/sesion";

export const metadata: Metadata = { title: "Ventas, compras y reseñas" };

export default function PaginaVentas() {
  return (
    <div className="contenedor max-w-xl pt-4 md:pt-12">
      <div className="flex items-center gap-1">
        <BotonAtras href="/perfil" />
        <h1 className="text-3xl leading-tight font-extrabold">Ventas, compras y reseñas</h1>
      </div>
      <Suspense fallback={<Cargando />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  await exigirPerfil("/perfil/ventas", "perfil");
  const ventas = await obtenerMisVentas();
  if (ventas.length === 0) {
    return (
      <EstadoVacio
        Icono={HandshakeIcon}
        nivel="h2"
        titulo="Todavía no hay nada aquí"
        className="py-12"
        accion={
          <Link href="/buscar" className={buttonVariants({ variant: "outline" })}>
            Ver qué se vende
          </Link>
        }
      >
        <p>
          Cuando marques algo como vendido y digas a quién, o te lo marquen a ti, saldrá aquí con sus
          reseñas.
        </p>
      </EstadoVacio>
    );
  }

  const porHacer = ventas.filter(leToca);
  const demas = ventas.filter((venta) => !leToca(venta));
  return (
    <>
      <Lista titulo="Te falta hacer" ventas={porHacer} />
      <Lista titulo={porHacer.length > 0 ? "Lo demás" : "Todas"} ventas={demas} />
    </>
  );
}

function Lista({ titulo, ventas }: { titulo: string; ventas: Venta[] }) {
  if (ventas.length === 0) return null;
  return (
    <section className="mt-7">
      <h2 className="text-xl font-bold">{titulo}</h2>
      <ul className="mt-2 divide-y border-y">
        {ventas.map((venta) => (
          <Fila key={venta.id} venta={venta} />
        ))}
      </ul>
    </section>
  );
}

function Fila({ venta }: { venta: Venta }) {
  const { soyVendedor, titulo, centimos, hace, persona, publicacion, conversacion } = venta;
  return (
    <li className="py-5">
      <div className="flex gap-4">
        {publicacion ? (
          <Image
            src={publicacion.foto}
            alt=""
            width={144}
            height={144}
            unoptimized
            className="size-18 shrink-0 rounded-lg bg-muted object-cover"
          />
        ) : (
          <span className="flex size-18 shrink-0 items-center justify-center rounded-lg bg-muted">
            <TagIcon aria-hidden className="size-8 text-muted-foreground" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="font-sans leading-snug font-semibold wrap-anywhere">{titulo}</h3>
          <p className="mt-0.5 text-sm wrap-anywhere text-muted-foreground">
            {soyVendedor ? "Se lo vendiste a " : "Se lo compraste a "}
            <Link
              href={rutaPerfilPublico(persona.codigo)}
              className="font-semibold text-foreground underline underline-offset-4"
            >
              {persona.nombre}
            </Link>{" "}
            {hace}, por {formatearPrecio(centimos)}
          </p>
        </div>
      </div>
      <Estado venta={venta} />
      {conversacion && (
        <Link
          href={rutaConversacion(conversacion)}
          className={buttonVariants({ variant: "link", size: "texto", className: "mt-1" })}
        >
          Ver la conversación
        </Link>
      )}
    </li>
  );
}

/** En qué va y qué puede hacer quien mira. */
function Estado({ venta }: { venta: Venta }) {
  const { id, soyVendedor, situacion, persona, publicacion, miResena, suResena } = venta;
  const nombre = persona.nombre.split(" ")[0];

  if (situacion === "por-confirmar") {
    return soyVendedor ? (
      <p className="mt-3">Falta que {nombre} confirme la compra.</p>
    ) : (
      <div className="mt-3">
        <p className="mb-2.5 font-semibold">¿Es verdad que se lo compraste?</p>
        <ConfirmarCompra venta={id} />
      </div>
    );
  }
  if (situacion === "rechazada") {
    return (
      <div className="mt-3">
        <p>{nombre} dice que no lo compró.</p>
        {publicacion && (
          <Link
            href={`${publicacion.ruta}?vender=1`}
            className={buttonVariants({ variant: "outline", size: "sm", className: "mt-2.5" })}
          >
            Elegir a otra persona
          </Link>
        )}
      </div>
    );
  }
  return (
    <div className="mt-3 space-y-3">
      {miResena === null ? (
        <DejarResena venta={id} persona={nombre} />
      ) : (
        <Resena
          titulo="Tu reseña"
          {...miResena}
        >
          {miResena.retirada && (
            <p className="mt-1 text-sm text-muted-foreground">
              La retiramos porque no cumplía las reglas.
            </p>
          )}
        </Resena>
      )}
      {suResena && (
        <Resena titulo={`Reseña de ${nombre}`} {...suResena}>
          {suResena.texto && (
            <BotonReportar tipo="resena" objeto={suResena.id} persona={persona}>
              Reportar esta reseña
            </BotonReportar>
          )}
        </Resena>
      )}
    </div>
  );
}

function Resena({
  titulo,
  estrellas,
  texto,
  children,
}: {
  titulo: string;
  estrellas: number;
  texto: string | null;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-lg bg-secondary px-4 py-3">
      <p className="flex flex-wrap items-center gap-x-2.5">
        <span className="font-semibold">{titulo}</span>
        <Estrellas cuantas={estrellas} />
      </p>
      {texto && <p className="mt-1 wrap-anywhere">{texto}</p>}
      {children}
    </div>
  );
}

const Cargando = () => (
  <div role="status" aria-label="Cargando" className="mt-7 space-y-5">
    <Skeleton className="h-28" />
    <Skeleton className="h-28" />
  </div>
);
