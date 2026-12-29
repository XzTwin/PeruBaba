"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { z } from "zod";

import { avisarEnElCelular } from "@/lib/avisos/avisar";
import { obtenerMiPerfil, obtenerSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { esquemaMensaje } from "@/lib/validaciones";

import { explicar, FALLA_NUESTRA, SIN_SESION, type Fallo } from "./motivos";

/** `id` lo pone el celular: si lo envía dos veces porque se cortó internet, llega uno solo. */
const esquemaEnvio = z.object({ destino: z.uuid(), id: z.uuid(), texto: esquemaMensaje });
export type Envio = z.input<typeof esquemaEnvio>;

/** El primer mensaje a quien vende. Abre la conversación o sigue la que ya había. */
export async function escribirAVendedor(
  envio: Envio,
): Promise<{ ok: true; codigo: string } | Fallo | { ok: false; sinCuenta: true }> {
  if (!(await obtenerMiPerfil())) return { ok: false, sinCuenta: true };
  const { success, data } = esquemaEnvio.safeParse(envio);
  if (!success) return FALLA_NUESTRA;

  const { data: codigo, error } = await (await crearClienteServidor()).rpc("escribir_a_vendedor", {
    p_publicacion: data.destino,
    p_id: data.id,
    p_texto: data.texto,
  });
  if (error) {
    return explicar("escribir a vendedor", error, {
      no_disponible: "Esta publicación ya no está a la venta.",
    });
  }
  after(() => avisarEnElCelular(data.id));
  // Para que al volver a la publicación diga «Seguir conversando».
  refresh();
  return { ok: true, codigo };
}

export async function enviarMensaje(
  envio: Envio,
): Promise<{ ok: true; numero: number; enviado: string } | Fallo> {
  if (!(await obtenerSesion())) return SIN_SESION;
  const { success, data } = esquemaEnvio.safeParse(envio);
  if (!success) return FALLA_NUESTRA;

  const { data: filas, error } = await (await crearClienteServidor()).rpc("enviar_mensaje", {
    p_conversacion: data.destino,
    p_id: data.id,
    p_texto: data.texto,
  });
  if (error) {
    return explicar("enviar mensaje", error, {
      no_disponible: "Esta conversación ya no existe.",
    });
  }
  after(() => avisarEnElCelular(data.id));
  return { ok: true, numero: filas[0].numero, enviado: filas[0].enviado_en };
}
