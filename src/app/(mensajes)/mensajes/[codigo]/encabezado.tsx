import { SealCheckIcon, TagIcon } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { BotonAtras } from "@/components/boton-atras";
import { EtiquetaPrecio } from "@/components/etiqueta-precio";
import { FotoPerfil } from "@/components/foto-perfil";
import type { Conversacion } from "@/lib/chat/conversaciones";
import { ETIQUETAS } from "@/lib/estados";
import { describirRespuesta } from "@/lib/formato";
import { rutaPerfilPublico } from "@/lib/rutas";
import { cn } from "@/lib/utils";

/** Con quién habla y por qué cosa. Siempre a la vista. */
export function Encabezado({
  conversacion,
  children,
}: {
  conversacion: Conversacion;
  /** Va al otro lado del nombre. */
  children?: ReactNode;
}) {
  const { persona, soyVendedor } = conversacion;
  const respuesta = !soyVendedor && describirRespuesta(persona.respuestaMinutos, true);
  return (
    <header className="@container">
      <div className="flex min-h-15 items-center gap-1 py-1 pr-2 pl-3 md:pr-4 md:pl-4">
        <div className="md:hidden">
          <BotonAtras href="/mensajes" />
        </div>
        <Link
          href={rutaPerfilPublico(persona.codigo)}
          className="flex min-w-0 items-center gap-3 rounded-full py-1 pl-1 hover:bg-secondary md:pr-4"
        >
          <FotoPerfil nombre={persona.nombre} url={persona.foto} className="size-10 text-base" />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5">
              <h1 className="truncate text-lg leading-tight font-bold">{persona.nombre}</h1>
              {persona.verificada && (
                <SealCheckIcon
                  role="img"
                  aria-label="Verificado"
                  weight="fill"
                  className="size-5 shrink-0 text-hoja"
                />
              )}
            </span>
            {respuesta && (
              <span className="block text-sm leading-tight text-balance text-muted-foreground">
                {respuesta}
              </span>
            )}
          </span>
        </Link>
        {children}
      </div>
      <Producto conversacion={conversacion} />
    </header>
  );
}

function Producto({ conversacion: { producto, titulo, soyVendedor } }: { conversacion: Conversacion }) {
  // Con el teclado abierto en un celular chico, el lugar es para los mensajes.
  const estilo =
    "flex items-center gap-3 border-y px-4 py-2 md:px-5 [@media(height<26rem)]:hidden";

  if (!producto) {
    return (
      <div className={estilo}>
        <span className="flex size-13 shrink-0 items-center justify-center rounded-lg bg-muted">
          <TagIcon aria-hidden className="size-6 text-muted-foreground" />
        </span>
        <p className="min-w-0 leading-snug">
          <span className="line-clamp-1 font-semibold wrap-anywhere">{titulo}</span>
          <span className="block text-sm text-muted-foreground">Ya no está publicado</span>
        </p>
      </div>
    );
  }

  const { situacion, foto, centimos, ruta } = producto;
  const contenido = (
    <>
      <Image
        src={foto}
        alt=""
        width={104}
        height={104}
        unoptimized
        className={cn(
          "size-13 shrink-0 rounded-lg bg-muted object-cover",
          situacion !== "activa" && "opacity-60",
        )}
      />
      {/* En un celular angosto o con la letra grande, el precio baja para no partir el título. */}
      <span className="flex min-w-0 flex-1 items-center gap-x-3 @max-[22rem]:flex-col @max-[22rem]:items-start">
        <span className="min-w-0 flex-1 leading-snug @max-[22rem]:w-full @max-[22rem]:flex-none">
          <span className="line-clamp-2 font-semibold text-balance wrap-anywhere @max-[22rem]:line-clamp-1">
            {titulo}
          </span>
          {situacion !== "activa" && (
            <span className="block text-sm font-bold">{ETIQUETAS[situacion]}</span>
          )}
        </span>
        <EtiquetaPrecio
          centimos={centimos}
          className="shrink-0 pl-3.5 [--etiqueta-fondo:var(--secondary)] [--etiqueta:2.125rem] @max-[22rem]:pl-2.5 @max-[22rem]:[--etiqueta-cabe:calc(100cqi-6.625rem)] @max-[22rem]:[--etiqueta:1.75rem]"
        />
      </span>
    </>
  );

  // En pausa o retirada solo la ve su dueño: a quien compra, el enlace le diría que ya no está.
  const seVe = situacion === "activa" || situacion === "vendida";
  if (!seVe && !soyVendedor) return <div className={estilo}>{contenido}</div>;
  return (
    <Link href={ruta} className={cn(estilo, "hover:bg-secondary/60")}>
      {contenido}
    </Link>
  );
}
