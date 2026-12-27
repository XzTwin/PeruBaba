"use client";

import {
  ArrowClockwiseIcon,
  CameraIcon,
  ImagesIcon,
  PlusIcon,
  XIcon,
} from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { toast } from "sonner";

import { ErrorDeCampo } from "@/components/campo";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { Album, FotoElegida } from "@/lib/album";
import { MAX_FOTOS } from "@/lib/fotos";
import { cn } from "@/lib/utils";

import { useAcomodar, useOrdenar } from "./use-ordenar";

export const useAlbum = (album: Album) =>
  useSyncExternalStore(album.suscribir, album.leer, album.leer);

const PASO_CON_TECLA: Record<string, number> = {
  ArrowLeft: -1,
  ArrowUp: -1,
  ArrowRight: 1,
  ArrowDown: 1,
};

/** Elegir, tomar, ordenar y quitar fotos. Suben solas mientras se sigue escribiendo. */
export function CampoFotos({
  album,
  elegir,
  error,
}: {
  album: Album;
  elegir: (de: Origen) => void;
  error?: string;
}) {
  const fotos = useAlbum(album);
  const lista = useRef<HTMLUListElement>(null);
  const [anuncio, setAnuncio] = useState("");
  const { alPresionar, estiloDe, moviendo, fueArrastre } = useOrdenar(lista, (id, posicion) =>
    album.mover(id, posicion),
  );
  useAcomodar(lista, fotos.map(({ id }) => id).join(), moviendo);

  function mover(foto: FotoElegida, posicion: number) {
    if (posicion < 0 || posicion >= fotos.length) return;
    album.mover(foto.id, posicion);
    setAnuncio(
      posicion === 0 ? "Ahora es la portada" : `Foto en el lugar ${posicion + 1} de ${fotos.length}`,
    );
  }

  return (
    <div>
      {fotos.length === 0 && (
        <div
          className={cn(
            "flex flex-col items-center rounded-2xl border-2 border-dashed border-input px-5 py-10 text-center",
            error && "border-destructive bg-error-suave",
          )}
        >
          <CameraIcon aria-hidden className="size-14 text-marca-texto" />
          <p className="mt-3 text-muted-foreground">
            Entran hasta {MAX_FOTOS}. Con luz de día se ven mejor.
          </p>
          <div className="mt-6 flex w-full max-w-64 flex-col gap-3">
            <Button type="button" onClick={() => elegir("galeria")}>
              <ImagesIcon aria-hidden weight="bold" />
              Elegir fotos
            </Button>
            <Button
              type="button"
              variant="outline"
              className="hidden pointer-coarse:flex"
              onClick={() => elegir("camara")}
            >
              <CameraIcon aria-hidden weight="bold" />
              Tomar una foto
            </Button>
          </div>
        </div>
      )}

      <ul
        ref={lista}
        aria-label="Tus fotos"
        className={cn("relative grid grid-cols-3 gap-2", fotos.length === 0 && "hidden")}
        onContextMenu={(evento) => evento.preventDefault()}
      >
        {fotos.map((foto, i) => (
          <li
            key={foto.id}
            data-pieza={foto.id}
            style={estiloDe(foto.id, i)}
            className={cn(
              "relative aspect-square rounded-lg bg-muted select-none [-webkit-touch-callout:none]",
              moviendo === foto.id
                ? "z-10 scale-105 shadow-xl"
                : "transition-[translate,scale] duration-150",
            )}
          >
            <button
              type="button"
              aria-label={
                i === 0 ? "Portada" : `Foto ${i + 1} de ${fotos.length}. Poner de portada`
              }
              aria-describedby="ayuda-fotos"
              className="block size-full overflow-hidden rounded-lg"
              onPointerDown={(evento) => alPresionar(evento, foto.id)}
              onClick={() => !fueArrastre() && mover(foto, 0)}
              onKeyDown={(evento: KeyboardEvent) => {
                const paso = PASO_CON_TECLA[evento.key];
                if (!paso) return;
                evento.preventDefault();
                mover(foto, i + paso);
              }}
            >
              {foto.vista && (
                <Image
                  src={foto.vista}
                  alt=""
                  width={160}
                  height={160}
                  unoptimized
                  draggable={false}
                  className="size-full object-cover"
                />
              )}
              {i === 0 && (
                <span
                  aria-hidden
                  className="absolute bottom-1.5 left-1.5 rounded-full bg-foreground px-2.5 py-0.5 text-xs font-bold text-background"
                >
                  Portada
                </span>
              )}
            </button>
            <EstadoDeFoto foto={foto} reintentar={album.reintentar} />
            <button
              type="button"
              aria-label={`Quitar foto ${i + 1}`}
              onClick={() => {
                album.quitar(foto.id);
                setAnuncio("Foto quitada");
              }}
              className="absolute -top-1 -right-1 flex size-11 items-start justify-end rounded-lg p-1.5"
            >
              <span className="flex size-7 items-center justify-center rounded-full bg-background shadow-md">
                <XIcon aria-hidden weight="bold" className="size-4" />
              </span>
            </button>
          </li>
        ))}
        {fotos.length < MAX_FOTOS && (
          <li>
            <button
              type="button"
              onClick={() => elegir("galeria")}
              className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-input text-sm font-semibold text-marca-texto hover:bg-secondary"
            >
              <PlusIcon aria-hidden weight="bold" className="size-7" />
              Agregar
            </button>
          </li>
        )}
      </ul>

      <p
        id="ayuda-fotos"
        className={cn("mt-3 text-sm text-muted-foreground", fotos.length < 2 && "sr-only")}
      >
        La primera es la portada. Toca otra para ponerla de portada, o mantenla apretada y muévela.
        <span className="sr-only"> Con el teclado, usa las flechas.</span>
      </p>
      {fotos.length > 0 && fotos.length < MAX_FOTOS && (
        <Button
          type="button"
          variant="link"
          size="texto"
          className="mt-1 hidden pointer-coarse:inline-flex"
          onClick={() => elegir("camara")}
        >
          <CameraIcon aria-hidden weight="bold" />
          Tomar otra foto
        </Button>
      )}
      <p role="status" className="sr-only">
        {anuncio}
      </p>
      <ErrorDeCampo id="fotos" mensaje={error} />
    </div>
  );
}

function EstadoDeFoto({ foto, reintentar }: { foto: FotoElegida; reintentar: () => void }) {
  if (foto.estado === "lista") return null;
  if (foto.estado === "fallo") {
    return (
      <button
        type="button"
        onClick={reintentar}
        className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-lg bg-foreground/75 px-1 text-center text-sm leading-tight font-bold text-background"
      >
        <ArrowClockwiseIcon aria-hidden weight="bold" className="size-6" />
        No subió. Reintentar
      </button>
    );
  }
  return (
    <span
      role="status"
      aria-label={foto.estado === "preparando" ? "Preparando foto" : "Subiendo foto"}
      className={cn(
        "pointer-events-none absolute flex items-center justify-center",
        foto.estado === "preparando"
          ? "inset-0"
          : "right-1.5 bottom-1.5 size-7 rounded-full bg-background shadow-md",
      )}
    >
      <Spinner className={cn("text-marca-texto", foto.estado === "subiendo" && "size-4")} />
    </span>
  );
}

type Origen = "galeria" | "camara";

/** Abre la galería o la cámara. `entradas` va en cualquier parte de la pantalla. */
export function useElegirFotos(album: Album) {
  const galeria = useRef<HTMLInputElement>(null);
  const camara = useRef<HTMLInputElement>(null);

  useEffect(() => {
    window.addEventListener("online", album.reintentar);
    return () => window.removeEventListener("online", album.reintentar);
  }, [album]);

  async function alElegir(entrada: HTMLInputElement) {
    const archivos = [...(entrada.files ?? [])];
    // Permite volver a elegir la misma foto.
    entrada.value = "";
    const { sobraron, ilegibles } = await album.agregar(archivos);
    if (ilegibles) {
      toast.error(
        ilegibles === 1
          ? "No pudimos abrir una foto. Prueba con otra."
          : `No pudimos abrir ${ilegibles} fotos. Prueba con otras.`,
      );
    } else if (sobraron) {
      toast.error(`Entran hasta ${MAX_FOTOS} fotos. Dejamos las primeras.`);
    }
  }

  return {
    elegir: (de: Origen) => (de === "galeria" ? galeria : camara).current?.click(),
    entradas: (
      <>
        <input
          ref={galeria}
          type="file"
          accept="image/*"
          multiple
          hidden
          aria-label="Elegir fotos del producto"
          onChange={(evento) => void alElegir(evento.target)}
        />
        <input
          ref={camara}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          aria-label="Tomar una foto del producto"
          onChange={(evento) => void alElegir(evento.target)}
        />
      </>
    ),
  };
}
