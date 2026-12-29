"use client";

import { MagnifyingGlassMinusIcon, MagnifyingGlassPlusIcon } from "@phosphor-icons/react/dist/ssr";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Campo, describir } from "@/components/campo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { revisarDni } from "@/lib/acciones/administrar";
import { SIN_INTERNET } from "@/lib/sin-internet";
import { cn } from "@/lib/utils";
import { esquemaDni } from "@/lib/validaciones";
import { RECHAZOS } from "@/lib/verificaciones";

/** Un toque la agranda, para leer las letras chicas. */
export function VerDocumento({ src, nombre }: { src: string; nombre: string }) {
  const [grande, setGrande] = useState(false);
  const Icono = grande ? MagnifyingGlassMinusIcon : MagnifyingGlassPlusIcon;
  return (
    <div className="relative mt-3 overflow-hidden rounded-xl border bg-muted">
      <button
        type="button"
        aria-pressed={grande}
        aria-label={grande ? "Ver la foto completa" : "Agrandar la foto"}
        onClick={() => setGrande(!grande)}
        className={cn("block max-h-[70dvh] w-full overflow-auto", grande ? "cursor-zoom-out" : "cursor-zoom-in")}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- next/image guardaría una copia. */}
        <img
          src={src}
          alt={`DNI de ${nombre}`}
          referrerPolicy="no-referrer"
          className={cn("mx-auto", grande ? "w-[250%] max-w-none" : "max-h-[60dvh] object-contain")}
        />
      </button>
      <span className="pointer-events-none absolute right-3 bottom-3 flex size-11 items-center justify-center rounded-full bg-background shadow-md">
        <Icono aria-hidden weight="bold" className="size-6" />
      </span>
    </div>
  );
}

export function Decidir({ verificacion, nombre }: { verificacion: string; nombre: string }) {
  const [errores, setErrores] = useState<{ dni?: string; motivo?: string }>({});
  const [enviando, setEnviando] = useState<"dni" | "motivo">();
  const [ocupado, empezar] = useTransition();
  const primero = nombre.split(" ")[0];

  function enviar(campo: "dni" | "motivo", valor: string) {
    const revisado = esquemaDni.safeParse(valor);
    const error =
      campo === "dni"
        ? revisado.error?.issues[0].message
        : valor
          ? undefined
          : "Elige por qué no pasa.";
    setErrores({ [campo]: error });
    if (error) return;
    setEnviando(campo);
    empezar(async () => {
      const resultado = await revisarDni(
        verificacion,
        campo === "dni" ? { dni: valor } : { motivo: valor },
      ).catch(() => SIN_INTERNET);
      if (!resultado.ok) setErrores({ [campo]: resultado.mensaje });
      else {
        toast.success(
          campo === "dni"
            ? `${primero} ya tiene el sello. Borramos la foto.`
            : `Le avisamos a ${primero}. Borramos la foto.`,
        );
      }
    });
  }

  const alEnviar = (campo: "dni" | "motivo") => (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    enviar(campo, String(new FormData(evento.currentTarget).get(campo)));
  };

  return (
    <>
      <form noValidate onSubmit={alEnviar("dni")} className="mt-7">
        <Campo
          id="dni"
          etiqueta="Número de DNI que ves en la foto"
          ayuda="No lo guardamos: solo sirve para que el mismo DNI no verifique dos cuentas."
          error={errores.dni}
        >
          <Input
            id="dni"
            name="dni"
            inputMode="numeric"
            autoComplete="off"
            maxLength={12}
            className="max-w-60 tracking-widest"
            {...describir("dni", { ayuda: true, error: errores.dni })}
          />
        </Campo>
        <Button type="submit" disabled={ocupado} className="mt-4 w-full sm:w-auto">
          {ocupado && enviando === "dni" && <Spinner />}
          Todo coincide: dar el sello
        </Button>
      </form>

      <form noValidate onSubmit={alEnviar("motivo")} className="mt-8 border-t pt-6">
        <Campo id="motivo" etiqueta="Si no pasa, ¿por qué?" error={errores.motivo}>
          <NativeSelect
            id="motivo"
            name="motivo"
            defaultValue=""
            {...describir("motivo", { error: errores.motivo })}
          >
            <option value="" disabled>
              Elige un motivo
            </option>
            {Object.entries(RECHAZOS).map(([id, { marca }]) => (
              <option key={id} value={id}>
                {marca}
              </option>
            ))}
          </NativeSelect>
        </Campo>
        <Button type="submit" variant="outline" disabled={ocupado} className="mt-4 w-full sm:w-auto">
          {ocupado && enviando === "motivo" && <Spinner />}
          No dar el sello
        </Button>
      </form>
    </>
  );
}
