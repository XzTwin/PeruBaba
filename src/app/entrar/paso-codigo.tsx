"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import { useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";

import { ErrorDeCampo, describir } from "@/components/campo";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { BUZON_DEMO } from "@/lib/entorno";
import { mensajeDeEntrada } from "@/lib/errores-entrada";
import { rutaBienvenida } from "@/lib/rutas";
import { crearClienteNavegador } from "@/lib/supabase/navegador";

import { guardarCodigoPendiente, type CodigoPendiente } from "./codigo-pendiente";

const LARGO = 6;
const ESPERA_SEGUNDOS = 60;

export function PasoCodigo({
  pendiente,
  volver,
  enviarCodigo,
  cambiarCorreo,
}: {
  pendiente: CodigoPendiente;
  volver: string;
  enviarCodigo: (correo: string) => Promise<string | undefined>;
  cambiarCorreo: () => void;
}) {
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState<string>();
  const [entrando, setEntrando] = useState(false);

  function rechazar(mensaje: string) {
    // El campo se vuelve a habilitar ya mismo: apagado no podría recibir el cursor.
    flushSync(() => {
      setError(mensaje);
      setCodigo("");
      setEntrando(false);
    });
    campo.current?.focus();
  }

  async function entrar(token: string) {
    if (entrando) return;
    if (token.length < LARGO) return rechazar(`Escribe los ${LARGO} números del código.`);

    setEntrando(true);
    setError(undefined);
    const supabase = crearClienteNavegador();
    const { data, error: fallo } = await supabase.auth.verifyOtp({
      email: pendiente.correo,
      token,
      type: "email",
    });
    if (fallo || !data.user) return rechazar(mensajeDeEntrada(fallo ?? {}));

    const { data: perfil } = await supabase
      .from("perfiles")
      .select("id")
      .eq("id", data.user.id)
      .maybeSingle();

    guardarCodigoPendiente(null);
    // Carga la página de cero: así todo lo que se vio sin cuenta se vuelve a pedir.
    window.location.replace(perfil ? volver : rutaBienvenida(volver));
  }

  return (
    <div className="animate-aparecer">
      <h1 className="text-[2.125rem] leading-[1.08] font-extrabold">Revisa tu correo</h1>
      <p className="mt-3">
        Enviamos un código a <strong className="wrap-anywhere">{pendiente.correo}</strong>
      </p>
      <Button variant="link" size="texto" disabled={entrando} onClick={cambiarCorreo}>
        No es mi correo
      </Button>

      <form
        className="mt-4"
        noValidate
        onSubmit={(evento) => {
          evento.preventDefault();
          void entrar(codigo);
        }}
      >
        <Label htmlFor={id}>Código de {LARGO} números</Label>
        <InputOTP
          ref={campo}
          id={id}
          containerClassName="mt-2"
          maxLength={LARGO}
          pattern={REGEXP_ONLY_DIGITS}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          disabled={entrando}
          value={codigo}
          // Al pegar "123 456" o "Tu código es 123456" se queda solo con los números.
          pasteTransformer={(texto) => texto.replace(/\D/g, "").slice(0, LARGO)}
          onChange={(valor) => {
            setCodigo(valor);
            if (valor) setError(undefined);
          }}
          onComplete={entrar}
          {...describir(id, { error })}
        >
          {Array.from({ length: LARGO }, (_, i) => (
            <InputOTPSlot key={i} index={i} invalido={Boolean(error)} />
          ))}
        </InputOTP>
        <ErrorDeCampo id={id} mensaje={error} />

        <Button type="submit" className="mt-6 w-full" disabled={entrando}>
          {entrando ? (
            <>
              <Spinner /> Entrando…
            </>
          ) : (
            "Entrar"
          )}
        </Button>
      </form>

      <Reenviar
        key={pendiente.enviadoEn}
        enviadoEn={pendiente.enviadoEn}
        disabled={entrando}
        reenviar={async () => {
          const fallo = await enviarCodigo(pendiente.correo);
          if (fallo) toast.error(fallo);
          else toast.success("Te enviamos otro código");
        }}
      />

      {BUZON_DEMO && (
        <p className="mt-6 rounded-lg bg-secondary px-4 py-3.5">
          Estás en la demo.{" "}
          <a
            href={BUZON_DEMO}
            target="_blank"
            rel="noreferrer"
            className="font-bold text-marca-texto underline underline-offset-4"
          >
            Abre el buzón de prueba
          </a>{" "}
          para ver tu código.
        </p>
      )}
    </div>
  );
}

function Reenviar({
  enviadoEn,
  disabled,
  reenviar,
}: {
  enviadoEn: number;
  disabled: boolean;
  reenviar: () => Promise<void>;
}) {
  const [ahora, setAhora] = useState(enviadoEn);
  const [enviando, setEnviando] = useState(false);
  const faltan = Math.ceil(ESPERA_SEGUNDOS - (ahora - enviadoEn) / 1000);

  useEffect(() => {
    const actualizar = () => setAhora(Date.now());
    const primera = setTimeout(actualizar);
    const reloj = setInterval(actualizar, 1000);
    return () => {
      clearTimeout(primera);
      clearInterval(reloj);
    };
  }, []);

  return (
    <div className="mt-6 text-muted-foreground">
      <p>¿No llega? Mira en Spam o en Promociones.</p>
      {faltan > 0 ? (
        <p className="flex min-h-11 items-center">Puedes pedir otro en {faltan} s.</p>
      ) : (
        <Button
          variant="link"
          size="texto"
          disabled={disabled || enviando}
          onClick={async () => {
            setEnviando(true);
            await reenviar();
            setEnviando(false);
          }}
        >
          {enviando ? "Enviando…" : "Enviarme otro código"}
        </Button>
      )}
    </div>
  );
}
