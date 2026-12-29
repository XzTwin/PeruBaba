import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { crearClientePublico, crearClienteServidor } from "@/lib/supabase/servidor";

export const COLUMNAS_PERFIL =
  "id, codigo, nombre, foto_path, vende_desde, verificado_en, suspendido_en, resenas_total, resenas_promedio, respuesta_minutos, creado_en, distrito:distritos(id, nombre, provincia)" as const;

export type Perfil = {
  id: string;
  codigo: string;
  nombre: string;
  foto_path: string | null;
  vende_desde: string | null;
  verificado_en: string | null;
  suspendido_en: string | null;
  resenas_total: number;
  resenas_promedio: number | null;
  respuesta_minutos: number | null;
  creado_en: string;
  distrito: { id: string; nombre: string; provincia: string };
};

export const etiquetaPerfil = (codigo: string) => `perfil:${codigo}`;

/** Perfil que ve cualquiera. Se guarda unos minutos y se renueva al editarlo. */
export async function obtenerPerfilPublico(codigo: string): Promise<Perfil | null> {
  "use cache";
  cacheTag(etiquetaPerfil(codigo));
  cacheLife("minutes");

  const { data } = await crearClientePublico()
    .from("perfiles")
    .select(COLUMNAS_PERFIL)
    .eq("codigo", codigo)
    .maybeSingle()
    .throwOnError();
  return data;
}

/** Si quien mira bloqueó a esa persona. Cada quien ve solo sus propios bloqueos. */
export async function laBloquee(id: string) {
  const { data } = await (await crearClienteServidor())
    .from("bloqueos")
    .select("bloqueado_id")
    .eq("bloqueado_id", id)
    .maybeSingle()
    .throwOnError();
  return data !== null;
}

/** A quienes bloqueó quien mira, desde la última vez. */
export async function obtenerBloqueados() {
  const { data } = await (await crearClienteServidor())
    .from("bloqueos")
    .select("persona:perfiles!bloqueos_bloqueado_id_fkey(id, codigo, nombre, foto_path)")
    .order("creado_en", { ascending: false })
    .throwOnError();
  return data.map(({ persona }) => persona);
}

export async function contarBloqueados() {
  const { count } = await (await crearClienteServidor())
    .from("bloqueos")
    .select("bloqueado_id", { count: "exact", head: true })
    .throwOnError();
  return count ?? 0;
}

/** Por qué suspendieron la cuenta de quien mira. Nadie más lo lee. */
export async function obtenerMotivoDeSuspension() {
  const { data } = await (await crearClienteServidor())
    .from("perfiles_privados")
    .select("motivo_suspension")
    .maybeSingle()
    .throwOnError();
  return data?.motivo_suspension ?? null;
}
