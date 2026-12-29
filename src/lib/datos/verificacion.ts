import "server-only";

import { cache } from "react";

import { obtenerSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";

export type MiVerificacion = {
  situacion: "pendiente" | "aprobada" | "rechazada";
  motivo: string | null;
  foto_path: string | null;
};

/** La última que pidió quien mira. Null si nunca la pidió. */
export const obtenerMiVerificacion = cache(async (): Promise<MiVerificacion | null> => {
  const sesion = await obtenerSesion();
  if (!sesion) return null;
  const { data } = await (await crearClienteServidor())
    .from("verificaciones")
    .select("situacion, motivo, foto_path")
    // Un administrador puede leer todas: aquí solo va la suya.
    .eq("persona_id", sesion.id)
    .order("enviada_en", { ascending: false })
    .limit(1)
    .maybeSingle()
    .throwOnError();
  return data as MiVerificacion | null;
});
