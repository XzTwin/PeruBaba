"use client";

import { ChatCircleDotsIcon, TagIcon } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { SinLeer } from "@/components/contador-sin-leer";
import { EstadoVacio } from "@/components/estado-vacio";
import { FotoPerfil } from "@/components/foto-perfil";
import { buttonVariants } from "@/components/ui/button";
import { escucharChat } from "@/lib/chat/conexion";
import { pedirConversaciones, type Conversacion } from "@/lib/chat/conversaciones";
import { formatearCuando } from "@/lib/formato";
import { rutaConversacion } from "@/lib/rutas";
import { pedirClienteNavegador } from "@/lib/supabase/al-usarlo";
import { cn } from "@/lib/utils";

/** Se pone al día sola cuando llega un mensaje o cuando alguien lee uno. */
export function ListaConversaciones({
  inicial,
  alAbrir,
}: {
  inicial: Conversacion[];
  alAbrir: Date;
}) {
  const abierta = useParams().codigo;
  const [{ lista, ahora }, setLista] = useState({ lista: inicial, ahora: alAbrir });

  useEffect(
    () =>
      escucharChat(() => {
        pedirClienteNavegador()
          .then((supabase) => pedirConversaciones(supabase))
          .then((nueva) => setLista({ lista: nueva, ahora: new Date() }))
          // Sin internet se queda la que está. Al volver, se revisa otra vez.
          .catch(() => {});
      }),
    [],
  );

  return (
    <section
      className={cn(
        "w-full px-4 pt-4 pb-[calc(var(--alto-barra)+env(safe-area-inset-bottom)+1rem)] md:-ml-2 md:pt-6 md:pb-6 md:pl-2",
        lista.length > 0 &&
          "md:sticky md:top-18 md:h-[calc(100dvh-4.5rem)] md:w-88 md:shrink-0 md:overflow-y-auto",
      )}
    >
      <h1 className="text-3xl font-extrabold">Mensajes</h1>
      {lista.length === 0 ? (
        <EstadoVacio
          Icono={ChatCircleDotsIcon}
          nivel="h2"
          titulo="Todavía no tienes mensajes"
          className="py-12 md:py-20"
          accion={
            <Link href="/buscar" className={buttonVariants({ variant: "outline" })}>
              Ver qué se vende
            </Link>
          }
        >
          <p>Cuando le escribas a alguien, o alguien te escriba, la conversación aparecerá aquí.</p>
        </EstadoVacio>
      ) : (
        <ul className="-mx-2 mt-3 space-y-0.5">
          {lista.map((conversacion) => (
            <Fila
              key={conversacion.codigo}
              conversacion={conversacion}
              abierta={conversacion.codigo === abierta}
              ahora={ahora}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function Fila({
  conversacion: { codigo, persona, titulo, producto, ultimo, sinLeer: faltan },
  abierta,
  ahora,
}: {
  conversacion: Conversacion;
  abierta: boolean;
  ahora: Date;
}) {
  // Lo que llega a la que está abierta se lee al momento.
  const sinLeer = abierta ? 0 : faltan;
  return (
    <li>
      <Link
        href={rutaConversacion(codigo)}
        aria-current={abierta ? "page" : undefined}
        className="flex gap-4 rounded-xl px-2 py-2.5 hover:bg-secondary aria-[current]:bg-secondary"
      >
        <span className="relative size-16 shrink-0">
          {producto ? (
            <Image
              src={producto.foto}
              alt=""
              width={128}
              height={128}
              unoptimized
              className={cn(
                "size-16 rounded-lg bg-muted object-cover",
                producto.situacion !== "activa" && "opacity-60",
              )}
            />
          ) : (
            <span className="flex size-16 items-center justify-center rounded-lg bg-muted">
              <TagIcon aria-hidden className="size-7 text-muted-foreground" />
            </span>
          )}
          <FotoPerfil
            nombre={persona.nombre}
            url={persona.foto}
            className="absolute -right-1.5 -bottom-1 size-7.5 text-xs ring-2 ring-background"
          />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className="min-w-0 flex-1 truncate font-heading font-bold">{persona.nombre}</span>
            <span className="shrink-0 text-sm text-muted-foreground">
              {formatearCuando(ultimo.enviado, ahora)}
            </span>
          </span>
          <span className="block truncate text-sm text-muted-foreground">
            {producto?.situacion === "vendida" && "Vendido · "}
            {titulo}
          </span>
          <span className="flex items-center gap-2">
            <span className={cn("min-w-0 flex-1 truncate", sinLeer > 0 && "font-bold")}>
              {ultimo.mio && "Tú: "}
              {ultimo.texto}
            </span>
            <SinLeer cuantos={sinLeer} />
          </span>
        </span>
      </Link>
    </li>
  );
}
