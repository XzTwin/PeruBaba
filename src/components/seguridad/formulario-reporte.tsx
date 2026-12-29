"use client";

import { useState, useTransition, type FormEvent } from "react";

import { Aviso } from "@/components/aviso";
import { Campo, describir, ErrorDeCampo } from "@/components/campo";
import { FilaOpcion } from "@/components/fila-opcion";
import { Button } from "@/components/ui/button";
import { DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { reportar } from "@/lib/acciones/seguridad";
import { MOTIVOS_DE_REPORTE, type MotivoReporte } from "@/lib/reportes";
import { SIN_INTERNET } from "@/lib/sin-internet";
import { erroresPorCampo, esquemaReporte, LARGO_REPORTE } from "@/lib/validaciones";

import { useBloqueo } from "./bloquear";
import type { DatosDeReportar } from "./reportar";

/** Se vuelve a crear cada vez que se abre: así no queda el «Gracias» de la vez anterior. */
export function FormularioReporte(props: DatosDeReportar) {
  const [enviado, setEnviado] = useState(false);
  return enviado ? <Gracias {...props} /> : <Formulario {...props} alEnviar={() => setEnviado(true)} />;
}

function Formulario({ tipo, objeto, persona, alEnviar }: DatosDeReportar & { alEnviar: () => void }) {
  const nombre = persona.nombre.split(" ")[0];
  const [esOtra, setEsOtra] = useState(false);
  const [errores, setErrores] = useState<Record<string, string | undefined>>({});
  const [fallo, setFallo] = useState<string>();
  const [ocupado, empezar] = useTransition();

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const { data, error } = esquemaReporte.safeParse({
      motivo: datos.get("motivo") as MotivoReporte,
      detalle: datos.get("detalle"),
    });
    setErrores(error ? erroresPorCampo(error) : {});
    setFallo(undefined);
    if (!data) return;
    empezar(async () => {
      const resultado = await reportar({ tipo, objeto }, data).catch(() => SIN_INTERNET);
      if (resultado.ok) alEnviar();
      else setFallo(resultado.mensaje);
    });
  }

  return (
    <>
      <DialogTitle>
        {tipo === "publicacion"
          ? "¿Qué pasa con esta publicación?"
          : tipo === "resena"
            ? "¿Qué pasa con esta reseña?"
            : `¿Qué pasa con ${nombre}?`}
      </DialogTitle>
      <form noValidate onSubmit={enviar} className="-mx-1 mt-4 min-h-0 overflow-y-auto p-1">
        <div
          role="radiogroup"
          aria-label="Motivo"
          className="space-y-2"
          onChange={(evento) => {
            setEsOtra((evento.target as HTMLInputElement).value === "otro");
            setErrores({});
          }}
          {...describir("motivo", { error: errores.motivo })}
        >
          {MOTIVOS_DE_REPORTE[tipo].map(([motivo, texto]) => (
            <FilaOpcion key={motivo} nombre="motivo" valor={motivo} titulo={texto} />
          ))}
        </div>
        <ErrorDeCampo id="motivo" mensaje={errores.motivo} />

        <div className="mt-5">
          <Campo
            id="detalle"
            etiqueta={esOtra ? "¿Qué pasó?" : "Cuéntanos más, si quieres"}
            error={errores.detalle}
          >
            <Textarea
              id="detalle"
              name="detalle"
              rows={2}
              maxLength={LARGO_REPORTE}
              className="max-h-40 min-h-20"
              {...describir("detalle", { error: errores.detalle })}
            />
          </Campo>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          {tipo === "chat"
            ? `Se envía una copia de los últimos 30 mensajes: es lo único de este chat que leerá quien lo revise. No le diremos a ${nombre} que fuiste tú.`
            : `No le diremos a ${nombre} que fuiste tú.`}
        </p>
        {fallo && (
          <Aviso tipo="error" className="mt-4">
            {fallo}
          </Aviso>
        )}
        <Button type="submit" className="mt-4 w-full" disabled={ocupado}>
          {ocupado && <Spinner />}
          Enviar reporte
        </Button>
      </form>
    </>
  );
}

function Gracias({ persona, cerrar, alBloquear }: DatosDeReportar) {
  const nombre = persona.nombre.split(" ")[0];
  const { ocupado, cambiar } = useBloqueo(persona, () => {
    cerrar();
    alBloquear?.();
  });
  return (
    <div role="status">
      <DialogTitle>Gracias por avisarnos</DialogTitle>
      <p className="mt-2">Una persona de nuestro equipo lo va a revisar.</p>
      {!persona.bloqueada && (
        <p className="mt-2">Si no quieres que {nombre} te escriba más, puedes bloquear su cuenta.</p>
      )}
      <div className="mt-6 grid gap-2.5">
        <Button onClick={cerrar}>Listo</Button>
        {!persona.bloqueada && (
          <Button variant="outline" disabled={ocupado} onClick={() => cambiar(true)}>
            {ocupado && <Spinner />}
            Bloquear a {nombre}
          </Button>
        )}
      </div>
    </div>
  );
}
