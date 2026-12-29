"use client";

import { IdentificationCardIcon } from "@phosphor-icons/react/dist/ssr";
import { useEffect, useRef, useState, useTransition } from "react";

import { Aviso } from "@/components/aviso";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { pedirVerificacion } from "@/lib/acciones/verificacion";
import { prepararFotoDocumento } from "@/lib/imagen";
import { SIN_INTERNET } from "@/lib/sin-internet";
import { pedirClienteNavegador } from "@/lib/supabase/al-usarlo";
import { useListo } from "@/lib/use-listo";

type Foto = { archivo: Blob; url: string };

/** La foto sube directo a un almacén privado: no pasa por ningún otro lado. */
async function enviar(usuarioId: string, { archivo }: Foto) {
  const supabase = await pedirClienteNavegador();
  const { data, error } = await supabase.storage
    .from("documentos")
    .upload(`${usuarioId}/${crypto.randomUUID()}.jpg`, archivo, {
      contentType: "image/jpeg",
      // Que no quede guardada en el navegador de quien la revisa.
      cacheControl: "0",
    });
  if (error) return SIN_INTERNET;
  return pedirVerificacion(data.path);
}

export function EnviarDni({ usuarioId }: { usuarioId: string }) {
  const listo = useListo();
  const entrada = useRef<HTMLInputElement>(null);
  const [foto, setFoto] = useState<Foto>();
  const [fallo, setFallo] = useState<string>();
  const [abriendo, setAbriendo] = useState(false);
  const [enviando, empezar] = useTransition();

  // Libera la memoria de la vista previa anterior.
  useEffect(() => () => void (foto && URL.revokeObjectURL(foto.url)), [foto]);

  async function alElegir(archivo: File | undefined) {
    if (!archivo) return;
    setFallo(undefined);
    setAbriendo(true);
    try {
      const lista = await prepararFotoDocumento(archivo);
      setFoto({ archivo: lista, url: URL.createObjectURL(lista) });
    } catch {
      setFallo("No pudimos abrir esa foto, o es muy chica. Prueba con otra.");
    }
    setAbriendo(false);
  }

  const elegir = () => entrada.current?.click();
  return (
    <section className="mt-7">
      <h2 className="text-xl font-bold">{foto ? "¿Se lee bien?" : "Toma una foto de tu DNI"}</h2>
      <p className="mt-1">
        {foto
          ? "Mira que se lean tu nombre, tu número y las fechas."
          : "Solo el frente, donde está tu cara. Con luz, de cerca y sin reflejos."}
      </p>

      {foto ? (
        // eslint-disable-next-line @next/next/no-img-element -- Es un archivo de este celular.
        <img
          src={foto.url}
          alt="La foto de tu DNI"
          className="mt-4 max-h-96 w-full rounded-xl border bg-muted object-contain"
        />
      ) : (
        <button
          type="button"
          disabled={!listo || abriendo}
          onClick={elegir}
          className="mt-4 flex aspect-[1.586] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input px-4 text-center font-bold text-marca-texto hover:bg-accent disabled:opacity-60"
        >
          {abriendo ? (
            <Spinner />
          ) : (
            <IdentificationCardIcon aria-hidden className="size-12" />
          )}
          {abriendo ? "Abriendo…" : "Tomar o elegir la foto"}
        </button>
      )}
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        hidden
        aria-label="Elegir la foto de tu DNI"
        onChange={(evento) => {
          void alElegir(evento.target.files?.[0]);
          // Permite volver a elegir la misma foto.
          evento.target.value = "";
        }}
      />

      {fallo && (
        <Aviso tipo="error" className="mt-4">
          {fallo}
        </Aviso>
      )}
      {foto && (
        <div className="mt-4 grid gap-2.5">
          <Button
            disabled={enviando}
            onClick={() =>
              empezar(async () => {
                setFallo(undefined);
                const resultado = await enviar(usuarioId, foto).catch(() => SIN_INTERNET);
                if (!resultado.ok) setFallo(resultado.mensaje);
              })
            }
          >
            {enviando && <Spinner />}
            {enviando ? "Enviando…" : "Sí, enviar mi DNI"}
          </Button>
          <Button variant="outline" disabled={enviando || abriendo} onClick={elegir}>
            Tomar otra
          </Button>
        </div>
      )}
    </section>
  );
}
