"use client";

import { useState } from "react";

import { crearClienteNavegador } from "@/lib/supabase/navegador";
import { mensajeDeEntrada } from "@/lib/errores-entrada";
import type { Motivo } from "@/lib/rutas";

import { guardarCodigoPendiente, useCodigoPendiente } from "./codigo-pendiente";
import { PasoCodigo } from "./paso-codigo";
import { PasoCorreo } from "./paso-correo";

export type Google = "activo" | "inactivo" | "bloqueado";

/** Un solo camino para entrar y para crear la cuenta: nadie tiene que recordar si ya tenía una. */
export function FormularioEntrar({
  volver,
  motivo,
  google,
  aviso,
}: {
  volver: string;
  motivo?: Motivo;
  google: Google;
  aviso?: string;
}) {
  const pendiente = useCodigoPendiente();
  const [ultimoCorreo, setUltimoCorreo] = useState("");

  const regreso = () => {
    const url = new URL("/auth/callback", window.location.origin);
    if (volver !== "/") url.searchParams.set("volver", volver);
    return url.toString();
  };

  /** Devuelve el mensaje de error, o undefined si el correo salió. */
  async function enviarCodigo(correo: string) {
    const { error } = await crearClienteNavegador().auth.signInWithOtp({
      email: correo,
      options: { emailRedirectTo: regreso() },
    });
    if (error) return mensajeDeEntrada(error);
    setUltimoCorreo(correo);
    guardarCodigoPendiente({ correo, enviadoEn: Date.now() });
  }

  async function entrarConGoogle() {
    const { error } = await crearClienteNavegador().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: regreso() },
    });
    if (error) return mensajeDeEntrada(error);
  }

  if (pendiente) {
    return (
      <PasoCodigo
        pendiente={pendiente}
        volver={volver}
        enviarCodigo={enviarCodigo}
        cambiarCorreo={() => {
          setUltimoCorreo(pendiente.correo);
          guardarCodigoPendiente(null);
        }}
      />
    );
  }

  return (
    <PasoCorreo
      motivo={motivo}
      google={google}
      aviso={aviso}
      correoInicial={ultimoCorreo}
      enviarCodigo={enviarCodigo}
      entrarConGoogle={entrarConGoogle}
    />
  );
}
