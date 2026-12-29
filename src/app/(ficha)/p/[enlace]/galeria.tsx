"use client";

import { CaretLeftIcon, CaretRightIcon, XIcon } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";

import { BotonCompartir } from "@/components/boton-compartir";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ETIQUETAS, type Situacion } from "@/lib/estados";
import type { Foto } from "@/lib/url-fotos";
import { useCapa } from "@/lib/use-capa";
import { cn } from "@/lib/utils";

const RED = "flex size-11 items-center justify-center rounded-full bg-background/92 shadow-md";

/** Fotos que se pasan con el dedo. Al tocar una se ve completa. */
export function Galeria({
  fotos,
  titulo,
  situacion,
  ruta,
}: {
  fotos: Foto[];
  titulo: string;
  situacion: Situacion;
  ruta: string;
}) {
  const { valor, abrir, cerrar } = useCapa("foto");
  const { carril, actual, irA, alDeslizar } = useCarril();
  const elegida = Math.min(Math.max(Number(valor) || 1, 1), fotos.length) - 1;
  // La primera foto manda la forma del marco, sin llegar a extremos.
  const proporcion = Math.min(Math.max(fotos[0].ancho / fotos[0].alto, 0.8), 4 / 3);

  return (
    <div className="md:sticky md:top-26">
      <div className="group relative overflow-hidden bg-muted md:rounded-2xl">
        <ul
          ref={carril}
          onScroll={alDeslizar}
          aria-label="Fotos del producto"
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
        >
          {fotos.map(({ nombre, grande, ancho, alto }, i) => (
            <li key={nombre} className="w-full shrink-0 snap-center">
              <button
                type="button"
                aria-label={`Ver foto ${i + 1} de ${fotos.length} en grande`}
                onClick={() => abrir(String(i + 1))}
                className="block w-full cursor-zoom-in focus-visible:-outline-offset-4"
              >
                <Image
                  src={grande}
                  alt={i === 0 ? titulo : `${titulo}, foto ${i + 1}`}
                  width={ancho}
                  height={alto}
                  unoptimized
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : undefined}
                  style={{ aspectRatio: proporcion }}
                  className="w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>

        {situacion !== "activa" && (
          <p className="absolute top-3 left-3 rounded-full bg-foreground px-4 py-1.5 font-heading font-bold text-background md:top-4 md:left-4">
            {ETIQUETAS[situacion]}
          </p>
        )}
        {/* Lo que está en pausa o retirado, los demás no lo pueden abrir. */}
        {(situacion === "activa" || situacion === "vendida") && (
          <div className="absolute top-3 right-3 md:top-4 md:right-4">
            <BotonCompartir ruta={ruta} titulo={titulo} soloIcono />
          </div>
        )}
        {fotos.length > 1 && (
          <>
            <p className="absolute right-3 bottom-3 rounded-full bg-foreground/80 px-3 py-1 text-sm font-bold text-background md:right-4 md:bottom-4">
              <span className="sr-only">Foto </span>
              {actual + 1} / {fotos.length}
            </p>
            <Flechas actual={actual} total={fotos.length} irA={irA} />
          </>
        )}
      </div>

      {fotos.length > 1 && (
        <ul aria-label="Elegir foto" className="mt-3 hidden gap-2.5 md:flex">
          {fotos.map(({ nombre, mini }, i) => (
            <li key={nombre} className="w-18">
              <button
                type="button"
                aria-label={`Foto ${i + 1}`}
                aria-current={i === actual || undefined}
                onClick={() => irA(i)}
                className={cn(
                  "block aspect-square w-full overflow-hidden rounded-lg border-2",
                  i === actual ? "border-foreground" : "border-transparent opacity-75 hover:opacity-100",
                )}
              >
                <Image src={mini} alt="" width={72} height={72} unoptimized className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={valor !== null} onOpenChange={(abierta) => !abierta && cerrar()}>
        <DialogContent completa className="bg-black text-white">
          <DialogTitle className="sr-only">Fotos de {titulo}</DialogTitle>
          <Completa fotos={fotos} titulo={titulo} inicial={elegida} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Completa({ fotos, titulo, inicial }: { fotos: Foto[]; titulo: string; inicial: number }) {
  const { carril, actual, irA, alDeslizar } = useCarril(inicial);

  return (
    <div className="group relative h-full">
      <ul
        ref={carril}
        onScroll={alDeslizar}
        tabIndex={0}
        aria-label="Usa las flechas para pasar las fotos"
        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-contain [scrollbar-width:none]"
      >
        {fotos.map(({ nombre, grande, ancho, alto }, i) => (
          <li key={nombre} className="flex w-full shrink-0 snap-center items-center justify-center">
            <Image
              src={grande}
              alt={`${titulo}, foto ${i + 1}`}
              width={ancho}
              height={alto}
              unoptimized
              className="max-h-full w-full object-contain"
            />
          </li>
        ))}
      </ul>
      <DialogClose aria-label="Cerrar" className={cn(RED, "absolute top-3 right-3 text-foreground")}>
        <XIcon aria-hidden weight="bold" className="size-5.5" />
      </DialogClose>
      {fotos.length > 1 && (
        <>
          <p className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3.5 py-1 font-bold">
            {actual + 1} / {fotos.length}
          </p>
          <Flechas actual={actual} total={fotos.length} irA={irA} />
        </>
      )}
    </div>
  );
}

/** En el celular se pasa con el dedo: las flechas son para el mouse y el teclado. */
function Flechas({ actual, total, irA }: { actual: number; total: number; irA: (i: number) => void }) {
  return [
    { a: actual - 1, nombre: "Foto anterior", Icono: CaretLeftIcon, lado: "left-3" },
    { a: actual + 1, nombre: "Foto siguiente", Icono: CaretRightIcon, lado: "right-3" },
  ].map(({ a, nombre, Icono, lado }) => (
    <button
      key={nombre}
      type="button"
      aria-label={nombre}
      disabled={a < 0 || a >= total}
      onClick={() => irA(a)}
      className={cn(
        RED,
        "absolute top-1/2 hidden -translate-y-1/2 text-foreground disabled:invisible md:flex",
        lado,
      )}
    >
      <Icono aria-hidden weight="bold" className="size-5.5" />
    </button>
  ));
}

function useCarril(inicial = 0) {
  const carril = useRef<HTMLUListElement>(null);
  const [actual, setActual] = useState(inicial);

  // Abre en la foto que se tocó, sin que se vea pasar a las demás.
  useLayoutEffect(() => {
    const elemento = carril.current!;
    elemento.scrollLeft = inicial * elemento.clientWidth;
  }, [inicial]);

  return {
    carril,
    actual,
    alDeslizar() {
      const { scrollLeft, clientWidth } = carril.current!;
      setActual(Math.round(scrollLeft / clientWidth));
    },
    irA(i: number) {
      const elemento = carril.current!;
      elemento.scrollTo({ left: i * elemento.clientWidth, behavior: "smooth" });
    },
  };
}
