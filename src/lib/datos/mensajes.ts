import "server-only";

import { cache } from "react";

import { pedirConversaciones, pedirMensajes } from "@/lib/chat/conversaciones";
import { obtenerSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";

export const obtenerConversaciones = cache(async () => pedirConversaciones(await crearClienteServidor()));

/** Con sus últimos mensajes. Null si no existe o es de otras personas. */
export async function obtenerConversacion(codigo: string, yo: string) {
  const supabase = await crearClienteServidor();
  const [conversacion] = await pedirConversaciones(supabase, codigo);
  if (!conversacion) return null;
  return {
    conversacion,
    mensajes: await pedirMensajes(supabase, { conversacion: conversacion.id, yo }),
  };
}

/** El código de la que ya tiene con quien vende esto, para seguirla en vez de abrir otra. */
export async function obtenerCodigoDeConversacion(publicacionId: string) {
  const sesion = await obtenerSesion();
  if (!sesion) return null;
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("conversaciones")
    .select("codigo")
    .eq("publicacion_id", publicacionId)
    .eq("comprador_id", sesion.id)
    .maybeSingle()
    .throwOnError();
  return data?.codigo ?? null;
}
