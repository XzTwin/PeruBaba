"use client";

import { ArrowDownIcon } from "@phosphor-icons/react/dist/ssr";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Aviso } from "@/components/aviso";
import { OfrecerAvisos } from "@/components/ofrecer-avisos";
import { Button } from "@/components/ui/button";
import { cambiarSituacion } from "@/lib/acciones/publicaciones";
import type { Conversacion as Datos } from "@/lib/chat/conversaciones";
import type { Mensaje } from "@/lib/chat/mensajes";
import type { PorEnviar } from "@/lib/chat/por-enviar";
import { respuestasRapidas, YA_SE_VENDIO } from "@/lib/chat/respuestas";
import { useConversacion } from "@/lib/chat/use-conversacion";
import { formatearDia } from "@/lib/formato";
import { cn } from "@/lib/utils";

import { Burbuja, BurbujaPorEnviar } from "./burbuja";
import { Encabezado } from "./encabezado";
import { Escribir } from "./escribir";

export function Conversacion({
  conversacion: inicial,
  mensajes: primeros,
  yo,
  alAbrir,
  claveAvisos,
}: {
  conversacion: Datos;
  mensajes: Mensaje[];
  yo: string;
  alAbrir: Date;
  /** Para activar los avisos en este equipo. Null si el servidor no los tiene. */
  claveAvisos: string | null;
}) {
  const chat = useConversacion(inicial, primeros, yo);
  const { conversacion, mensajes, porEnviar } = chat;
  const { soyVendedor, producto, leidosPorLaOtra, persona } = conversacion;
  const zona = useRef<HTMLDivElement>(null);
  const [pidiendo, setPidiendo] = useState(false);
  /** Hasta qué mensaje vio, si subió a leer los anteriores. */
  const [vistoHasta, setVistoHasta] = useState<number | null>(null);

  const ultimo = mensajes.at(-1)!;
  const hayNuevo = vistoHasta !== null && !ultimo.mio && ultimo.numero > vistoHasta;
  const rapidas = respuestasRapidas({
    soyVendedor,
    situacion: producto?.situacion ?? null,
    mensajes: [...mensajes, ...porEnviar.map(({ texto }) => ({ mio: true, texto }))],
  });

  // La lista está dada vuelta: el cero es abajo, donde está lo último.
  const irAlFinal = () => zona.current?.scrollTo({ top: 0 });

  function enviar(texto: string) {
    irAlFinal();
    void chat.enviar(texto);
  }

  async function verAnteriores() {
    setPidiendo(true);
    await chat.pedirAnteriores().catch(() => toast.error("No se pudo. Revisa tu internet."));
    setPidiendo(false);
  }

  return (
    <>
      <Encabezado conversacion={conversacion} />

      <div className="relative min-h-0 flex-1">
        <div
          ref={zona}
          role="log"
          aria-label={`Mensajes con ${persona.nombre}`}
          tabIndex={0}
          onScroll={({ currentTarget }) => {
            const arriba = currentTarget.scrollTop < -80;
            if (arriba !== (vistoHasta !== null)) setVistoHasta(arriba ? ultimo.numero : null);
          }}
          className="flex h-full flex-col-reverse overflow-y-auto overscroll-contain px-4 -outline-offset-3 md:px-6"
        >
          {/* Uno solo adentro: así se lee de arriba abajo aunque la lista esté dada vuelta. */}
          <div className="py-4">
            {chat.hayAnteriores ? (
              <div className="text-center">
                <Button variant="link" size="texto" disabled={pidiendo} onClick={verAnteriores}>
                  {pidiendo ? "Buscando…" : "Ver mensajes anteriores"}
                </Button>
              </div>
            ) : (
              <Consejos soyVendedor={soyVendedor} />
            )}
            <Mensajes
              mensajes={mensajes}
              porEnviar={porEnviar}
              persona={persona.nombre}
              leidosPorLaOtra={leidosPorLaOtra}
              alAbrir={alAbrir}
              reintentar={chat.enviar}
            />
            {claveAvisos && mensajes.some(({ mio }) => mio) && (
              <OfrecerAvisos clave={claveAvisos} className="mt-6 rounded-2xl border px-4 py-3">
                ¿Te avisamos cuando {persona.nombre.split(" ")[0]} te escriba?
              </OfrecerAvisos>
            )}
          </div>
        </div>
        {hayNuevo && (
          <Button
            size="sm"
            onClick={irAlFinal}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 animate-aparecer shadow-lg"
          >
            <ArrowDownIcon aria-hidden weight="bold" />
            Mensaje nuevo
          </Button>
        )}
      </div>

      {soyVendedor && producto?.situacion === "activa" && dijoQueSeVendio(mensajes) && (
        <OfrecerMarcarVendida codigo={producto.codigo} alMarcar={chat.ponerVendida} />
      )}
      <Escribir rapidas={rapidas} enviar={enviar} />
    </>
  );
}

const dijoQueSeVendio = (mensajes: Mensaje[]) =>
  mensajes.findLast(({ mio }) => mio)?.texto === YA_SE_VENDIO;

function Consejos({ soyVendedor }: { soyVendedor: boolean }) {
  return (
    <Aviso className="mx-auto max-w-md text-sm">
      {soyVendedor ? (
        <p>
          Reúnanse de día, en un lugar público. Si te pagan con Yape o Plin, revisa en tu app que el
          dinero llegó: una captura se puede falsificar.
        </p>
      ) : (
        <p>
          Reúnanse de día, en un lugar público. Revisa el producto antes de pagar y no adelantes
          dinero, ni para «separarlo».
        </p>
      )}
    </Aviso>
  );
}

function Mensajes({
  mensajes,
  porEnviar,
  persona,
  leidosPorLaOtra,
  alAbrir,
  reintentar,
}: {
  mensajes: Mensaje[];
  porEnviar: PorEnviar[];
  persona: string;
  leidosPorLaOtra: number;
  alAbrir: Date;
  reintentar: (texto: string, id: string) => void;
}) {
  const ahora = useAhora(alAbrir);
  const ultimo = mensajes.at(-1)!;
  return (
    <ol>
      {mensajes.map((mensaje, i) => {
        const anterior = mensajes[i - 1];
        const dia = formatearDia(mensaje.enviado, ahora);
        const otroDia = !anterior || formatearDia(anterior.enviado, ahora) !== dia;
        return (
          <li
            key={mensaje.id}
            className={cn(anterior && (anterior.mio === mensaje.mio ? "mt-1" : "mt-3"))}
          >
            {otroDia && (
              <p className="mt-5 mb-3 text-center text-sm font-semibold text-muted-foreground">{dia}</p>
            )}
            <Burbuja
              mensaje={mensaje}
              persona={persona}
              estado={
                mensaje === ultimo && mensaje.mio && porEnviar.length === 0
                  ? mensaje.numero <= leidosPorLaOtra
                    ? "Visto"
                    : "Enviado"
                  : undefined
              }
            />
          </li>
        );
      })}
      {porEnviar.map((pendiente) => (
        <li key={pendiente.id} className={ultimo.mio ? "mt-1" : "mt-3"}>
          <BurbujaPorEnviar
            {...pendiente}
            reintentar={() => reintentar(pendiente.texto, pendiente.id)}
          />
        </li>
      ))}
    </ol>
  );
}

/** Para que «Hoy» siga siendo hoy si dejan la conversación abierta de un día para otro. */
function useAhora(alAbrir: Date) {
  const [ahora, setAhora] = useState(alAbrir);
  useEffect(() => {
    const reloj = setInterval(() => setAhora(new Date()), 60_000);
    return () => clearInterval(reloj);
  }, []);
  return ahora;
}

function OfrecerMarcarVendida({ codigo, alMarcar }: { codigo: string; alMarcar: () => void }) {
  const [marcando, setMarcando] = useState(false);

  async function marcar() {
    setMarcando(true);
    const { ok } = await cambiarSituacion(codigo, "vendida").catch(() => ({ ok: false }));
    setMarcando(false);
    if (!ok) return toast.error("No se pudo. Revisa tu internet y vuelve a intentar.");
    toast.success("¡Felicitaciones por tu venta!");
    alMarcar();
  }

  return (
    <div className="flex animate-aparecer flex-wrap items-center gap-x-4 gap-y-2 border-t px-4 py-3 md:px-6">
      <p className="flex-1 basis-52">Márcala como vendida y nadie más te escribirá por ella.</p>
      <Button variant="outline" size="sm" disabled={marcando} onClick={marcar}>
        Marcar como vendida
      </Button>
    </div>
  );
}
