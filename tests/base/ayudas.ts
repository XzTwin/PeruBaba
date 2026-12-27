import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/tipos";

import type { SupabaseLocal } from "../../herramientas/supabase-local.mjs";

export type Cliente = SupabaseClient<Database>;
export type Persona = { cliente: Cliente; id: string };

/** El mismo cliente que usa la app, conectado al Postgres en memoria. */
export const nuevoCliente = (local: SupabaseLocal) =>
  createClient<Database>("http://127.0.0.1:54321", local.clavePublica, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (entrada, opciones) => local.atender(new Request(entrada, opciones)) },
  });

export async function entrar(local: SupabaseLocal, correo: string): Promise<Persona> {
  const cliente = nuevoCliente(local);
  await cliente.auth.signInWithOtp({ email: correo });
  const { data, error } = await cliente.auth.verifyOtp({
    email: correo,
    token: local.ultimoCodigo(correo)!,
    type: "email",
  });
  if (error) throw error;
  return { cliente, id: data.user!.id };
}

export async function idDistrito(local: SupabaseLocal, nombre: string) {
  const [fila] = await local.sql<{ id: string }>("select id from distritos where nombre = $1", [nombre]);
  return fila.id;
}

export const crearPerfil = (cliente: Cliente, nombre: string, distritoId: string) =>
  cliente.rpc("crear_mi_perfil", {
    p_nombre: nombre,
    p_distrito_id: distritoId,
    p_terminos_version: "prueba-1",
  });

export const foto = (tipo = "image/webp", bytes = 2_000) =>
  new Blob([new Uint8Array(bytes)], { type: tipo });

export const nombreDeFoto = () => `${crypto.randomUUID()}_960x1280`;
