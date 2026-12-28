"use client";

import { ShieldWarningIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { Mensaje } from "@/lib/chat/mensajes";
import type { PorEnviar } from "@/lib/chat/por-enviar";
import { buscarAlerta, esDeAqui, partirEnTrozos, type Alerta } from "@/lib/chat/seguridad";
import { formatearHora } from "@/lib/formato";
import { MARCA } from "@/lib/marca";
import { cn } from "@/lib/utils";

const ALERTAS: Record<Alerta, { suyo: string; mio: string }> = {
  enlace: {
    suyo: "Ese enlace lleva a otra web. No pongas ahí tus claves ni tu tarjeta.",
    mio: "Los enlaces de otras webs hacen dudar a la gente. Mejor cuéntalo aquí.",
  },
  contacto: {
    suyo: `Si siguen fuera de ${MARCA.nombre}, no adelantes dinero ni compartas códigos.`,
    mio: "Compartiste un contacto. Es más seguro seguir conversando por aquí.",
  },
};

export function Burbuja({
  mensaje: { texto, mio, enviado },
  persona,
  estado,
}: {
  mensaje: Mensaje;
  persona: string;
  /** Si llegó o si ya lo vieron. Va solo en el último. */
  estado?: string;
}) {
  const alerta = buscarAlerta(texto);
  return (
    <>
      <Globo mio={mio}>
        <span className="sr-only">{mio ? "Tú" : persona}: </span>
        <TextoConEnlaces texto={texto} />
        <time
          dateTime={enviado}
          className="float-right mt-1.5 -mb-0.5 ml-3 text-xs whitespace-nowrap text-muted-foreground"
        >
          {formatearHora(enviado)}
        </time>
      </Globo>
      {alerta && (
        <p
          className={cn(
            "mt-1 flex w-fit max-w-[82%] gap-2 rounded-lg bg-aviso px-3 py-2 text-sm text-aviso-tinta",
            mio && "ml-auto",
          )}
        >
          <ShieldWarningIcon aria-hidden weight="fill" className="mt-0.5 size-4.5 shrink-0" />
          {ALERTAS[alerta][mio ? "mio" : "suyo"]}
        </p>
      )}
      {estado && <p className="mt-1 text-right text-sm text-muted-foreground">{estado}</p>}
    </>
  );
}

export function BurbujaPorEnviar({ texto, fallo, reintentar }: PorEnviar & { reintentar: () => void }) {
  return (
    <>
      <Globo mio>{texto}</Globo>
      {fallo !== undefined ? (
        <p role="alert" className="text-right text-sm font-semibold text-destructive">
          No se envió. {fallo}{" "}
          <Button
            variant="link"
            size="texto"
            className="px-1 text-sm text-destructive"
            onClick={reintentar}
          >
            Reintentar
          </Button>
        </p>
      ) : (
        <p className="mt-1 text-right text-sm text-muted-foreground">Enviando…</p>
      )}
    </>
  );
}

function Globo({ mio, children }: { mio: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        "w-fit max-w-[82%] rounded-2xl px-3.5 py-2 whitespace-pre-line wrap-anywhere after:clear-both after:block",
        mio ? "ml-auto rounded-br-sm bg-accent" : "rounded-bl-sm bg-secondary",
      )}
    >
      {children}
    </div>
  );
}

// El relleno agranda la zona para el dedo sin separar las líneas.
const estiloEnlace =
  "-my-2.5 inline-block py-2.5 text-left font-semibold wrap-anywhere underline underline-offset-2";

function TextoConEnlaces({ texto }: { texto: string }) {
  return partirEnTrozos(texto).map(({ texto: trozo, enlace }, i) => {
    if (!enlace) return trozo;
    return esDeAqui(enlace) ? (
      <Link key={i} href={enlace.pathname + enlace.search} className={estiloEnlace}>
        {trozo}
      </Link>
    ) : (
      <EnlaceDeAfuera key={i} texto={trozo} enlace={enlace} />
    );
  });
}

/** Antes de salir se ve a qué web lleva de verdad. */
function EnlaceDeAfuera({ texto, enlace }: { texto: string; enlace: URL }) {
  return (
    <Dialog>
      <DialogTrigger className={estiloEnlace}>{texto}</DialogTrigger>
      <DialogContent>
        <DialogTitle>Vas a salir de {MARCA.nombre}</DialogTitle>
        <p className="mt-2">
          Este enlace lleva a <strong className="wrap-anywhere">{enlace.hostname}</strong>
        </p>
        <p className="mt-2 text-muted-foreground">
          No pongas ahí tus claves, tu tarjeta ni códigos que te lleguen al celular.
        </p>
        <div className="mt-6 grid gap-2.5">
          <DialogClose render={<Button />}>Quedarme aquí</DialogClose>
          <a
            href={enlace.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className={buttonVariants({ variant: "outline" })}
          >
            Abrir el enlace
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}
