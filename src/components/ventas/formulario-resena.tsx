"use client";

import { StarIcon } from "@phosphor-icons/react/dist/ssr";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import { Aviso } from "@/components/aviso";
import { Campo, describir, ErrorDeCampo } from "@/components/campo";
import { Button } from "@/components/ui/button";
import { DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { dejarResena } from "@/lib/acciones/ventas";
import { SIN_INTERNET } from "@/lib/sin-internet";
import { erroresPorCampo, esquemaResena, LARGO_RESENA } from "@/lib/validaciones";
import { ESTRELLAS } from "@/lib/ventas";

import type { DatosDeResena } from "./dejar-resena";

export function FormularioResena({
  venta,
  persona,
  alDejarla,
  cerrar,
}: DatosDeResena & { cerrar: () => void }) {
  const [estrellas, setEstrellas] = useState<number>();
  const [errores, setErrores] = useState<Record<string, string | undefined>>({});
  const [fallo, setFallo] = useState<string>();
  const [ocupado, empezar] = useTransition();

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const texto = new FormData(evento.currentTarget).get("texto");
    const { data, error } = esquemaResena.safeParse({ estrellas, texto });
    setErrores(error ? erroresPorCampo(error) : {});
    setFallo(undefined);
    if (!data) return;
    empezar(async () => {
      const resultado = await dejarResena({ venta, ...data }).catch(() => SIN_INTERNET);
      if (!resultado.ok) return setFallo(resultado.mensaje);
      toast.success(`Gracias. Ya se ve en el perfil de ${persona}.`);
      cerrar();
      alDejarla?.();
    });
  }

  return (
    <>
      <DialogTitle>¿Cómo te fue con {persona}?</DialogTitle>
      <form noValidate onSubmit={enviar} className="-mx-1 overflow-y-auto px-1 pb-1">
        <fieldset className="mt-4" {...describir("estrellas", { error: errores.estrellas })}>
          <legend className="sr-only">Estrellas</legend>
          <div className="mx-auto grid max-w-72 grid-cols-5">
            {ESTRELLAS.map((nombre, i) => (
              <label
                key={nombre}
                className="cursor-pointer rounded-lg p-1.5 has-focus-visible:outline-3 has-focus-visible:outline-ring"
              >
                <input
                  type="radio"
                  name="estrellas"
                  value={i + 1}
                  checked={estrellas === i + 1}
                  onChange={() => {
                    setEstrellas(i + 1);
                    setErrores({ ...errores, estrellas: undefined });
                  }}
                  className="sr-only"
                />
                <StarIcon
                  aria-hidden
                  weight={estrellas !== undefined && i < estrellas ? "fill" : "regular"}
                  className="size-full max-h-11 text-estrella"
                />
                <span className="sr-only">
                  {i + 1} de 5: {nombre}
                </span>
              </label>
            ))}
          </div>
          <p aria-hidden className="mt-1 text-center font-heading font-bold">
            {estrellas ? ESTRELLAS[estrellas - 1] : "Toca una estrella"}
          </p>
        </fieldset>
        <ErrorDeCampo id="estrellas" mensaje={errores.estrellas} />

        <div className="mt-5">
          <Campo
            id="texto"
            etiqueta="Cuéntalo, si quieres"
            ayuda={`Lo verá cualquiera en el perfil de ${persona}, con tu nombre.`}
            error={errores.texto}
          >
            <Textarea
              id="texto"
              name="texto"
              rows={3}
              maxLength={LARGO_RESENA}
              placeholder="Ej. Llegó puntual y todo estaba como en las fotos."
              className="max-h-40 min-h-24"
              {...describir("texto", { ayuda: true, error: errores.texto })}
            />
          </Campo>
        </div>
        {fallo && (
          <Aviso tipo="error" className="mt-4">
            {fallo}
          </Aviso>
        )}
        <Button type="submit" className="mt-5 w-full" disabled={ocupado}>
          {ocupado && <Spinner />}
          Publicar reseña
        </Button>
        <p className="mt-2 text-center text-sm text-muted-foreground">Después no se puede cambiar.</p>
      </form>
    </>
  );
}
