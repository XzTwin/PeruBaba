import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { rutaBienvenida, rutaEntrar, type Motivo } from "@/lib/rutas";
import { crearClienteServidor } from "@/lib/supabase/servidor";

import { COLUMNAS_PERFIL, type Perfil } from "./datos/perfiles";

/** Quién está usando la app, o null si solo mira. Verifica la firma de la sesión. */
export const obtenerSesion = cache(async () => {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.getClaims();
  // Solo un 4xx dice que la sesión no vale. Si Supabase no responde, no sabemos: es
  // mejor mostrar el error que hacerle creer a la persona que su sesión se cerró.
  if (error && !(error.status && error.status >= 400 && error.status < 500)) throw error;
  if (!data) return null;

  return { id: data.claims.sub, correo: data.claims.email ?? null };
});

/** El nombre que trae la cuenta de Google, para no volver a escribirlo. */
export async function obtenerNombreDeGoogle(): Promise<string> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getUser();
  const nombre: unknown = data.user?.user_metadata.full_name ?? data.user?.user_metadata.name;
  return typeof nombre === "string" ? nombre : "";
}

/** Null si no entró o si entró pero todavía no completó su perfil. */
export const obtenerMiPerfil = cache(async (): Promise<Perfil | null> => {
  const sesion = await obtenerSesion();
  if (!sesion) return null;

  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("perfiles")
    .select(COLUMNAS_PERFIL)
    .eq("id", sesion.id)
    .maybeSingle()
    .throwOnError();
  return data;
});

/**
 * Para pantallas que necesitan cuenta. Manda a entrar o a completar el perfil,
 * y recuerda a dónde volver.
 */
export async function exigirPerfil(volver: string, motivo?: Motivo): Promise<Perfil> {
  if (!(await obtenerSesion())) redirect(rutaEntrar({ volver, motivo }));
  return (await obtenerMiPerfil()) ?? redirect(rutaBienvenida(volver));
}
