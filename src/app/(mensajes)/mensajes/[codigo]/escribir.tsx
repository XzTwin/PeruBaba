"use client";

import { PaperPlaneRightIcon } from "@phosphor-icons/react/dist/ssr";
import { useRef } from "react";

import { estiloPastilla } from "@/components/pastilla";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useListo } from "@/lib/use-listo";
import { cn } from "@/lib/utils";
import { esquemaMensaje, LARGO_MENSAJE } from "@/lib/validaciones";

/** Si el botón se quedara con el foco, el teclado del celular se cerraría en cada envío. */
const sinQuitarElFoco = { onMouseDown: (evento: React.MouseEvent) => evento.preventDefault() };

export function Escribir({ rapidas, enviar }: { rapidas: string[]; enviar: (texto: string) => void }) {
  const listo = useListo();
  const campo = useRef<HTMLTextAreaElement>(null);

  function enviarLoEscrito() {
    const { data: texto } = esquemaMensaje.safeParse(campo.current!.value);
    if (!texto) return campo.current!.focus();
    campo.current!.value = "";
    enviar(texto);
  }

  return (
    <form
      noValidate
      onSubmit={(evento) => {
        evento.preventDefault();
        enviarLoEscrito();
      }}
      className="border-t px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] md:px-5 md:pb-5"
    >
      {rapidas.length > 0 && (
        <ul
          aria-label="Respuestas rápidas"
          className="-mx-3 mb-2.5 flex scrollbar-none gap-2 overflow-x-auto px-3 md:mx-0 md:flex-wrap md:px-0"
        >
          {rapidas.map((texto) => (
            <li key={texto} className="shrink-0">
              <button
                type="button"
                disabled={!listo}
                onClick={() => enviar(texto)}
                className={cn(estiloPastilla, "font-semibold text-marca-texto")}
                {...sinQuitarElFoco}
              >
                {texto}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-end gap-2">
        <Textarea
          ref={campo}
          name="texto"
          rows={1}
          aria-label="Escribe tu mensaje"
          placeholder="Escribe tu mensaje"
          maxLength={LARGO_MENSAJE}
          onKeyDown={(evento) => {
            // En el celular, Enter baja de línea, como en WhatsApp.
            const conTeclado = window.matchMedia("(pointer: fine)").matches;
            if (evento.key !== "Enter" || evento.shiftKey || !conTeclado) return;
            // En medio de una tilde o de una palabra sugerida todavía no terminó de escribir.
            if (evento.nativeEvent.isComposing) return;
            evento.preventDefault();
            enviarLoEscrito();
          }}
          className="max-h-36 min-h-12 flex-1 resize-none rounded-3xl px-4.5 py-2.5 text-base"
        />
        <Button
          type="submit"
          aria-label="Enviar"
          disabled={!listo}
          className="size-12 min-h-0 px-0"
          {...sinQuitarElFoco}
        >
          <PaperPlaneRightIcon aria-hidden weight="fill" />
        </Button>
      </div>
    </form>
  );
}
