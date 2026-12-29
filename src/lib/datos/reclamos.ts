import "server-only";

import { z } from "zod";

import { crearClienteServidor } from "@/lib/supabase/servidor";

/** Los que faltan responder, desde el que vence primero, y los ya respondidos. */
export async function obtenerReclamos() {
  const supabase = await crearClienteServidor();
  const reclamos = () =>
    supabase.from("reclamos").select("id, anio, numero, tipo, nombre, responder_hasta, respondido_en");
  const [pendientes, respondidos] = await Promise.all([
    reclamos().is("respuesta", null).order("responder_hasta").order("numero").limit(200).throwOnError(),
    reclamos()
      .not("respuesta", "is", null)
      .order("respondido_en", { ascending: false })
      .limit(100)
      .throwOnError(),
  ]);
  return { pendientes: pendientes.data, respondidos: respondidos.data };
}

export async function obtenerReclamo(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const { data } = await (await crearClienteServidor())
    .from("reclamos")
    .select("*")
    .eq("id", id)
    .maybeSingle()
    .throwOnError();
  return data;
}
