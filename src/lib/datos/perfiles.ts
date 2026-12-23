import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { SUPABASE_URL } from "@/lib/entorno";
import { crearClientePublico } from "@/lib/supabase/servidor";

export const COLUMNAS_PERFIL =
  "id, codigo, nombre, foto_path, vende_desde, verificado_en, resenas_total, resenas_promedio, respuesta_minutos, creado_en, distrito:distritos(id, nombre, provincia)" as const;

export type Perfil = {
  id: string;
  codigo: string;
  nombre: string;
  foto_path: string | null;
  vende_desde: string | null;
  verificado_en: string | null;
  resenas_total: number;
  resenas_promedio: number | null;
  respuesta_minutos: number | null;
  creado_en: string;
  distrito: { id: string; nombre: string; provincia: string };
};

export const etiquetaPerfil = (codigo: string) => `perfil:${codigo}`;

export function urlFotoPerfil(fotoPath: string | null) {
  return fotoPath && `${SUPABASE_URL}/storage/v1/object/public/avatares/${fotoPath}`;
}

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
