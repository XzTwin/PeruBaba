"use client";

import { ChatCircleDotsIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useEffect,
  useEffectEvent,
  useOptimistic,
  useRef,
  useState,
} from "react";

import { Aviso } from "@/components/aviso";
import { BotonGuardar } from "@/components/boton-guardar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { escribirAVendedor } from "@/lib/acciones/mensajes";
import { PREGUNTAS } from "@/lib/chat/respuestas";
import { rutaConversacion, rutaEntrar } from "@/lib/rutas";
import { useCapa } from "@/lib/use-capa";
import { esquemaMensaje, LARGO_MENSAJE } from "@/lib/validaciones";

const PENDIENTE = "mensaje-al-volver";
// Con la letra grande en un celular angosto, sin el ícono entra la palabra completa.
const ancho = "min-w-0 flex-1 px-4 @max-[16rem]:[&_svg]:hidden";

type MensajeInicial = { publicacionId: string; id: string; texto: string };

const SIN_CUENTA = { ok: false as const, sinCuenta: true as const };
const SIN_INTERNET = {
  ok: false as const,
  mensaje: "No se envió. Revisa tu internet y vuelve a intentar.",
};

const mandar = ({ publicacionId, id, texto }: MensajeInicial) =>
  escribirAVendedor({ destino: publicacionId, id, texto }).catch(() => SIN_INTERNET);

function guardarPendiente(mensaje: MensajeInicial) {
  try {
    sessionStorage.setItem(PENDIENTE, JSON.stringify(mensaje));
  } catch {
    // Sin almacenamiento vuelve igual a esta página, solo que tendrá que elegir otra vez.
  }
}

/** Lo que quería decir antes de que le pidiéramos entrar. */
function recogerPendiente(publicacionId: string): MensajeInicial | null {
  try {
    const guardado: MensajeInicial | null = JSON.parse(sessionStorage.getItem(PENDIENTE) ?? "null");
    if (guardado?.publicacionId !== publicacionId) return null;
    sessionStorage.removeItem(PENDIENTE);
    return guardado;
  } catch {
    return null;
  }
}

/**
 * En el celular quedan fijas abajo: escribir es lo principal de esta pantalla. A quien no
 * tiene cuenta se le pide entrar recién después de elegir su pregunta, y al volver el
 * mensaje se envía solo.
 */
export function AccionesComprador({
  publicacionId,
  ruta,
  vendedor,
  conCuenta,
  guardada,
  conversacion,
}: {
  publicacionId: string;
  ruta: string;
  vendedor: string;
  conCuenta: boolean;
  guardada: boolean;
  /** El código de la que ya tiene con quien vende. */
  conversacion: string | null;
}) {
  const router = useRouter();
  const capa = useCapa("escribir");
  /** El texto que se está enviando. Al terminar vuelve solo a quedar vacío. */
  const [enviando, mostrarEnviando] = useOptimistic<string | undefined>(undefined);
  const [fallo, setFallo] = useState<string>();
  const intento = useRef<MensajeInicial>(undefined);

  function enviar(mensaje: MensajeInicial) {
    intento.current = mensaje;
    startTransition(async () => {
      mostrarEnviando(mensaje.texto);
      const resultado = conCuenta ? await mandar(mensaje) : SIN_CUENTA;
      startTransition(() => {
        if (resultado.ok) return router.replace(rutaConversacion(resultado.codigo));
        if ("sinCuenta" in resultado) {
          guardarPendiente(mensaje);
          return router.replace(rutaEntrar({ volver: ruta, motivo: "escribir" }));
        }
        setFallo(resultado.mensaje);
        if (!capa.valor) capa.abrir();
      });
    });
  }

  /** Si repite el mismo texto porque falló, es el mismo mensaje: no puede llegar dos veces. */
  function alElegir(texto: string) {
    const anterior = intento.current;
    enviar(anterior?.texto === texto ? anterior : { publicacionId, id: crypto.randomUUID(), texto });
  }

  const alVolver = useEffectEvent(() => {
    const pendiente = conCuenta && recogerPendiente(publicacionId);
    if (pendiente) enviar(pendiente);
  });
  useEffect(() => alVolver(), []);

  return (
    <>
      <div className="@container fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t bg-background px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:static md:mt-6 md:border-0 md:p-0">
        <BotonGuardar
          publicacionId={publicacionId}
          ruta={ruta}
          conCuenta={conCuenta}
          guardada={guardada}
        />
        {enviando ? (
          <Button className={ancho} disabled>
            <Spinner />
            Enviando tu mensaje…
          </Button>
        ) : conversacion ? (
          <Link href={rutaConversacion(conversacion)} className={buttonVariants({ className: ancho })}>
            <ChatCircleDotsIcon aria-hidden weight="fill" />
            Seguir conversando
          </Link>
        ) : (
          // Es un enlace para que funcione desde el primer momento: con internet lento, quien
          // toca antes de que la página esté lista también llega a escribir.
          <a
            href={`${ruta}?escribir=1`}
            className={buttonVariants({ className: ancho })}
            onClick={(evento) => {
              evento.preventDefault();
              capa.abrir();
            }}
          >
            <ChatCircleDotsIcon aria-hidden weight="fill" />
            <span className="line-clamp-2 wrap-anywhere">Escribirle a {vendedor}</span>
          </a>
        )}
      </div>

      <Dialog
        open={capa.valor !== null && !conversacion}
        onOpenChange={(abierto) => !abierto && !enviando && capa.cerrar()}
      >
        <DialogContent>
          <DialogTitle>Escríbele a {vendedor}</DialogTitle>
          <PrimerMensaje enviando={enviando} fallo={fallo} alElegir={alElegir} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function PrimerMensaje({
  enviando,
  fallo,
  alElegir,
}: {
  enviando?: string;
  fallo?: string;
  alElegir: (texto: string) => void;
}) {
  const campo = useRef<HTMLTextAreaElement>(null);
  const ocupado = enviando !== undefined;

  return (
    <div className="-mx-1 overflow-y-auto px-1 pb-1">
      <p className="mt-1 text-muted-foreground">Toca una pregunta y se envía.</p>
      {fallo && (
        <Aviso tipo="error" className="mt-4">
          {fallo}
        </Aviso>
      )}
      <ul className="mt-4 space-y-2.5">
        {PREGUNTAS.map((pregunta) => (
          <li key={pregunta}>
            <Button
              variant="outline"
              className="w-full"
              disabled={ocupado}
              onClick={() => alElegir(pregunta)}
            >
              {enviando === pregunta && <Spinner />}
              {pregunta}
            </Button>
          </li>
        ))}
      </ul>
      <form
        noValidate
        className="mt-6"
        onSubmit={(evento) => {
          evento.preventDefault();
          const { data: texto } = esquemaMensaje.safeParse(campo.current!.value);
          if (texto) alElegir(texto);
          else campo.current!.focus();
        }}
      >
        <Label htmlFor="mensaje">O escribe tu mensaje</Label>
        <Textarea
          ref={campo}
          id="mensaje"
          rows={2}
          maxLength={LARGO_MENSAJE}
          readOnly={ocupado}
          className="mt-2 max-h-40 min-h-20"
        />
        <Button type="submit" className="mt-3 w-full" disabled={ocupado}>
          Enviar
        </Button>
      </form>
    </div>
  );
}
