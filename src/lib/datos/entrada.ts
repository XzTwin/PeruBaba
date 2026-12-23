import "server-only";

import { cacheLife } from "next/cache";

import { SUPABASE_CLAVE_PUBLICA, SUPABASE_URL } from "@/lib/entorno";

/**
 * Pregunta a Supabase si Google está activado, para no mostrar un botón que
 * lleve a un error. Al activarlo en Supabase, aparece solo en unos minutos.
 */
export async function googleEstaActivo(): Promise<boolean> {
  "use cache";
  cacheLife("minutes");

  try {
    const respuesta = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_CLAVE_PUBLICA },
    });
    const ajustes: { external?: { google?: boolean } } = await respuesta.json();
    return ajustes.external?.google === true;
  } catch {
    return false;
  }
}
