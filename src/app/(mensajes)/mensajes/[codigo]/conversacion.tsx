"use client";

import {
  ArrowDownIcon,
  CheckCircleIcon,
  FlagIcon,
  ProhibitIcon,
} from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Aviso } from "@/components/aviso";
import { MenuOpciones } from "@/components/menu-opciones";
import { OfrecerAvisos } from "@/components/ofrecer-avisos";
import { BotonDesbloquear, ConfirmarBloqueo } from "@/components/seguridad/bloquear";
import { Reportar } from "@/components/seguridad/reportar";
import { Button, buttonVariants } from "@/components/ui/button";
import { ElegirComprador } from "@/components/ventas/elegir-comprador";
import type { Conversacion as Datos } from "@/lib/chat/conversaciones";
import type { Mensaje } from "@/lib/chat/mensajes";
import type { PorEnviar } from "@/lib/chat/por-enviar";
import { respuestasRapidas } from "@/lib/chat/respuestas";
import { useConversacion } from "@/lib/chat/use-conversacion";
import { formatearDia } from "@/lib/formato";
import { useCapa } from "@/lib/use-capa";
import { cn } from "@/lib/utils";

import { Burbuja, BurbujaPorEnviar } from "./burbuja";
import { Encabezado } from "./encabezado";
import { Escribir } from "./escribir";
import { TarjetaVenta } from "./tarjeta-venta";

export function Conversacion({
  conversacion: inicial,
  mensajes: primeros,
  yo,
  suspendida,
  alAbrir,
  claveAvisos,
}: {
  conversacion: Datos;
  mensajes: Mensaje[];
  yo: string;
  /** La cuenta de quien mira. */
  suspendida: boolean;
  alAbrir: Date;
  /** Para activar los avisos en este equipo. Null si el servidor no los tiene. */
  claveAvisos: string | null;
}) {
  const chat = useConversacion(inicial, primeros, yo);
  const { conversacion, mensajes, porEnviar } = chat;
  const { soyVendedor, producto, leidosPorLaOtra, persona } = conversacion;
  const nombre = persona.nombre.split(" ")[0];
  /** Lo que está abierto encima: el menú o lo que se eligió en él. */
  const capa = useCapa("hacer");
  const puedeVender =
    soyVendedor &&
    !suspendida &&
    (producto?.situacion === "activa" || producto?.situacion === "pausada");
  const zona = useRef<HTMLDivElement>(null);
  const [pidiendo, setPidiendo] = useState(false);
  /** Hasta qué mensaje vio, si subió a leer los anteriores. */
  const [vistoHasta, setVistoHasta] = useState<number | null>(null);

  const cerrada = suspendida || persona.suspendida || persona.bloqueada;
  const ultimo = mensajes.at(-1)!;
  const hayNuevo = vistoHasta !== null && !ultimo.mio && ultimo.numero > vistoHasta;
  // A quien ya te compró no hay que decirle «Ya se vendió».
  const rapidas = conversacion.venta
    ? []
    : respuestasRapidas({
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
      <Encabezado conversacion={conversacion}>
        <MenuOpciones
          className="ml-auto"
          abierto={capa.valor === "opciones"}
          abrir={() => capa.abrir("opciones")}
          cerrar={capa.cerrar}
          opciones={[
            ...(puedeVender
              ? [
                  {
                    texto: "Marcar como vendida",
                    Icono: CheckCircleIcon,
                    alTocar: () => capa.cambiar("vender"),
                  },
                ]
              : []),
            {
              texto: `Reportar a ${nombre}`,
              Icono: FlagIcon,
              alTocar: () => capa.cambiar("reportar"),
            },
            ...(persona.bloqueada
              ? []
              : [
                  {
                    texto: `Bloquear a ${nombre}`,
                    Icono: ProhibitIcon,
                    alTocar: () => capa.cambiar("bloquear"),
                  },
                ]),
          ]}
        />
      </Encabezado>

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
            {/* Con la venta marcada ya no hay mucho que esperar, y toca responder otra cosa. */}
            {claveAvisos && !conversacion.venta && !cerrada && mensajes.some(({ mio }) => mio) && (
              <OfrecerAvisos clave={claveAvisos} className="mt-6 rounded-2xl border px-4 py-3">
                ¿Te avisamos cuando {nombre} te escriba?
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

      <TarjetaVenta
        conversacion={conversacion}
        mensajes={mensajes}
        alCambiar={chat.actualizar}
        vender={() => capa.abrir("vender")}
      />
      {suspendida ? (
        <YaNoSeEscribe texto="Suspendimos tu cuenta: no puedes escribir mensajes.">
          <Link href="/perfil" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Ver por qué
          </Link>
        </YaNoSeEscribe>
      ) : persona.suspendida ? (
        <YaNoSeEscribe
          texto={`Suspendimos la cuenta de ${nombre}. No le pagues ni le entregues nada.`}
        />
      ) : persona.bloqueada ? (
        <YaNoSeEscribe texto={`Bloqueaste a ${nombre}. No pueden escribirse.`}>
          <BotonDesbloquear persona={persona} alDesbloquear={chat.actualizar} />
        </YaNoSeEscribe>
      ) : (
        <Escribir rapidas={rapidas} enviar={enviar} />
      )}

      <Reportar
        tipo="chat"
        objeto={conversacion.id}
        persona={persona}
        abierto={capa.valor === "reportar"}
        cerrar={capa.cerrar}
        alBloquear={chat.actualizar}
      />
      <ConfirmarBloqueo
        persona={persona}
        abierto={capa.valor === "bloquear"}
        cerrar={capa.cerrar}
        alBloquear={chat.actualizar}
      />
      {soyVendedor && producto && (
        <ElegirComprador
          codigo={producto.codigo}
          sugerida={persona.id}
          abierto={capa.valor === "vender"}
          cerrar={capa.cerrar}
          alMarcar={chat.actualizar}
        />
      )}
    </>
  );
}

/** En lugar de donde se escribe. */
const YaNoSeEscribe = ({ texto, children }: { texto: string; children?: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 border-t bg-secondary px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:px-6">
    <p className="flex-1 basis-52 font-semibold">{texto}</p>
    {children}
  </div>
);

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
