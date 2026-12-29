"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import { Aviso } from "@/components/aviso";
import { Campo, describir, ErrorDeCampo } from "@/components/campo";
import { FilaOpcion } from "@/components/fila-opcion";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { deshacerMedida, resolverReporte } from "@/lib/acciones/administrar";
import type { Medida, TipoReporte } from "@/lib/reportes";
import { SIN_INTERNET } from "@/lib/sin-internet";
import { erroresPorCampo, esquemaMedida, LARGO_EXPLICACION } from "@/lib/validaciones";

export function Decidir({
  reporte,
  tipo,
  persona,
}: {
  reporte: string;
  tipo: TipoReporte;
  /** Sin definir si cerró su cuenta: ya no hay nada que quitar. */
  persona: string | undefined;
}) {
  const [medida, setMedida] = useState<Medida>();
  const [errores, setErrores] = useState<Record<string, string | undefined>>({});
  const [fallo, setFallo] = useState<string>();
  const [ocupado, empezar] = useTransition();

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const { data, error } = esquemaMedida.safeParse({
      medida: datos.get("medida"),
      explicacion: datos.get("explicacion") ?? "",
    });
    setErrores(error ? erroresPorCampo(error) : {});
    setFallo(undefined);
    if (!data) return;
    empezar(async () => {
      const resultado = await resolverReporte(reporte, data).catch(() => SIN_INTERNET);
      if (resultado.ok) toast.success("Listo. Quedó resuelto.");
      else setFallo(resultado.mensaje);
    });
  }

  const cosa = tipo === "resena" ? "la reseña" : "la publicación";
  return (
    <form noValidate onSubmit={enviar}>
      <div
        role="radiogroup"
        aria-label="Qué hacer"
        className="space-y-2"
        onChange={(evento) => {
          setMedida((evento.target as HTMLInputElement).value as Medida);
          setErrores({});
        }}
        {...describir("medida", { error: errores.medida })}
      >
        <FilaOpcion nombre="medida" valor="ninguna" titulo="Nada: todo está bien" />
        {persona && (tipo === "publicacion" || tipo === "resena") && (
          <FilaOpcion
            nombre="medida"
            valor="retirar"
            titulo={`Retirar ${cosa}`}
            detalle={
              tipo === "resena"
                ? "Deja de verse y de contar en las estrellas."
                : "Deja de verse y no la puede volver a poner."
            }
          />
        )}
        {persona && (
          <FilaOpcion
            nombre="medida"
            valor="suspender"
            titulo={`Suspender a ${persona}`}
            detalle="No podrá publicar ni escribir. Lo que vende queda en pausa."
          />
        )}
      </div>
      <ErrorDeCampo id="medida" mensaje={errores.medida} />

      {medida && medida !== "ninguna" && (
        <div className="mt-5">
          <Campo
            id="explicacion"
            etiqueta="¿Por qué?"
            ayuda={`Es lo que va a leer ${persona}. No digas quién reportó.`}
            error={errores.explicacion}
          >
            <Textarea
              id="explicacion"
              name="explicacion"
              rows={2}
              maxLength={LARGO_EXPLICACION}
              className="min-h-20"
              {...describir("explicacion", { ayuda: true, error: errores.explicacion })}
            />
          </Campo>
        </div>
      )}
      {fallo && (
        <Aviso tipo="error" className="mt-4">
          {fallo}
        </Aviso>
      )}
      <Button type="submit" disabled={ocupado} className="mt-5 w-full sm:w-auto">
        {ocupado && <Spinner />}
        {medida === "suspender"
          ? `Suspender a ${persona}`
          : medida === "retirar"
            ? `Retirar ${cosa}`
            : "Cerrar el reporte"}
      </Button>
    </form>
  );
}

export function Deshacer({ reporte }: { reporte: string }) {
  const [ocupado, empezar] = useTransition();
  return (
    <Button
      variant="link"
      size="texto"
      className="mt-1"
      disabled={ocupado}
      onClick={() =>
        empezar(async () => {
          const resultado = await deshacerMedida(reporte).catch(() => SIN_INTERNET);
          if (resultado.ok) toast.success("Listo. Quedó como antes.");
          else toast.error(resultado.mensaje);
        })
      }
    >
      Nos equivocamos: deshacer
    </Button>
  );
}
