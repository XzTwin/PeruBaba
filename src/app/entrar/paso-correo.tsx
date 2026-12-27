"use client";

import { useId, useRef, useState, type FormEvent } from "react";

import { Aviso } from "@/components/aviso";
import { Campo, describir } from "@/components/campo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { sugerirCorreo } from "@/lib/correo";
import type { Motivo } from "@/lib/rutas";
import { useListo } from "@/lib/use-listo";
import { esquemaCorreo } from "@/lib/validaciones";

import type { Google } from "./formulario-entrar";
import { LogoGoogle } from "./logo-google";

const TITULOS: Record<Motivo | "general", string> = {
  general: "Entra o crea tu cuenta",
  vender: "Para vender, primero entra",
  mensajes: "Entra para ver tus mensajes",
  perfil: "Entra o crea tu cuenta",
  guardar: "Entra para guardarlo",
  escribir: "Entra para escribirle",
};

export function PasoCorreo({
  motivo,
  google,
  aviso,
  correoInicial,
  enviarCodigo,
  entrarConGoogle,
}: {
  motivo?: Motivo;
  google: Google;
  aviso?: string;
  correoInicial: string;
  enviarCodigo: (correo: string) => Promise<string | undefined>;
  entrarConGoogle: () => Promise<string | undefined>;
}) {
  const id = useId();
  const listo = useListo();
  const campo = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [sugerencia, setSugerencia] = useState<string | null>(null);
  const [enviando, setEnviando] = useState<"correo" | "google" | null>(null);

  function rechazar(mensaje: string) {
    setError(mensaje);
    campo.current?.focus();
  }

  async function enviar(destino: string) {
    setEnviando("correo");
    setError(undefined);
    const fallo = await enviarCodigo(destino);
    setEnviando(null);
    if (fallo) rechazar(fallo);
  }

  function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (enviando) return;

    const correo = campo.current!.value.trim().toLowerCase();
    const valido = esquemaCorreo.safeParse(correo);
    if (!valido.success) {
      return rechazar(correo ? valido.error.issues[0].message : "Escribe tu correo.");
    }

    // La primera vez pregunta; si la persona insiste, se respeta lo que escribió.
    const propuesta = sugerirCorreo(valido.data);
    if (propuesta && propuesta !== sugerencia) {
      setError(undefined);
      return setSugerencia(propuesta);
    }
    void enviar(valido.data);
  }

  async function alElegirGoogle() {
    setEnviando("google");
    setError(undefined);
    const fallo = await entrarConGoogle();
    if (fallo) {
      setEnviando(null);
      setError(fallo);
    }
  }

  return (
    <div className="animate-aparecer">
      <h1 className="text-[2.125rem] leading-[1.08] font-extrabold">{TITULOS[motivo ?? "general"]}</h1>

      {aviso && (
        <Aviso tipo="error" className="mt-5">
          {aviso}
        </Aviso>
      )}

      {google === "activo" && (
        <>
          <Button
            type="button"
            variant="outline"
            className="mt-7 w-full"
            disabled={!listo || enviando !== null}
            onClick={alElegirGoogle}
          >
            {enviando === "google" ? <Spinner /> : <LogoGoogle />}
            Continuar con Google
          </Button>
          <p className="my-6 flex items-center gap-4 text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            o con tu correo
          </p>
        </>
      )}

      <form onSubmit={alEnviar} noValidate className={google === "activo" ? "" : "mt-7"}>
        <Campo
          id={id}
          etiqueta="Tu correo"
          ayuda="Te enviaremos un código de 6 números. No necesitas contraseña."
          error={error}
        >
          <Input
            ref={campo}
            id={id}
            type="email"
            name="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="nombre@gmail.com"
            defaultValue={correoInicial}
            onChange={() => {
              setError(undefined);
              setSugerencia(null);
            }}
            {...describir(id, { ayuda: true, error })}
          />
        </Campo>

        <div role="status">
          {sugerencia && (
            <Aviso className="mt-4 animate-aparecer">
              <p>
                ¿Quisiste escribir <strong className="wrap-anywhere">{sugerencia}</strong>?
              </p>
              <Button
                type="button"
                variant="link"
                size="texto"
                className="text-aviso-tinta hover:text-aviso-tinta"
                onClick={() => {
                  campo.current!.value = sugerencia;
                  setSugerencia(null);
                  void enviar(sugerencia);
                }}
              >
                Sí, corregir y enviar
              </Button>
            </Aviso>
          )}
        </div>

        <Button type="submit" className="mt-6 w-full" disabled={!listo || enviando !== null}>
          {enviando === "correo" ? (
            <>
              <Spinner /> Enviando…
            </>
          ) : sugerencia ? (
            "No, está bien escrito"
          ) : (
            "Enviarme el código"
          )}
        </Button>
      </form>

      {google === "bloqueado" && (
        <p className="mt-6 text-sm text-muted-foreground">
          ¿Prefieres entrar con Google? Abre esta página en Chrome: desde aquí, Google no lo
          permite.
        </p>
      )}
    </div>
  );
}
