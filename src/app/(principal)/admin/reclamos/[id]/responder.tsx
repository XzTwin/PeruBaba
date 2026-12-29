"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import { Campo, describir } from "@/components/campo";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { responderReclamo } from "@/lib/acciones/administrar";
import { SIN_INTERNET } from "@/lib/sin-internet";
import { esquemaRespuesta, LARGO_RESPUESTA } from "@/lib/validaciones";

export function Responder({ reclamo, correo }: { reclamo: string; correo: string }) {
  const [error, setError] = useState<string>();
  const [ocupado, empezar] = useTransition();

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const { data, error: fallo } = esquemaRespuesta.safeParse(
      new FormData(evento.currentTarget).get("respuesta"),
    );
    setError(fallo?.issues[0].message);
    if (!data) return;
    empezar(async () => {
      const resultado = await responderReclamo(reclamo, data).catch(() => SIN_INTERNET);
      if (resultado.ok) toast.success("Respuesta guardada. Se la enviamos por correo.");
      else setError(resultado.mensaje);
    });
  }

  return (
    <form noValidate onSubmit={enviar} className="mt-8 border-t pt-6 print:hidden">
      <Campo
        id="respuesta"
        etiqueta="Tu respuesta"
        ayuda={`Se la enviamos a ${correo}. Después de enviarla no se puede cambiar.`}
        error={error}
      >
        <Textarea
          id="respuesta"
          name="respuesta"
          rows={6}
          maxLength={LARGO_RESPUESTA}
          className="min-h-40"
          {...describir("respuesta", { ayuda: true, error })}
        />
      </Campo>
      <Button type="submit" disabled={ocupado} className="mt-4 w-full sm:w-auto">
        {ocupado && <Spinner />}
        Enviar respuesta
      </Button>
    </form>
  );
}
