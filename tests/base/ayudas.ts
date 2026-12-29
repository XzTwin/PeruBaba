import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/tipos";

import type { SupabaseLocal } from "../../herramientas/supabase-local.mjs";

export type Cliente = SupabaseClient<Database>;
export type Persona = { cliente: Cliente; id: string };

/** El mismo cliente que usa la app, conectado al Postgres en memoria. */
export const nuevoCliente = (local: SupabaseLocal, clave = local.clavePublica) =>
  createClient<Database>("http://127.0.0.1:54321", clave, {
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

/** Para las pruebas que publican sin parar con la misma cuenta. Los topes tienen las suyas. */
export const sinTopes = (local: SupabaseLocal) =>
  local.sql("alter table publicaciones disable trigger publicaciones_cuidar_topes");

export const foto = (tipo = "image/webp", bytes = 2_000) =>
  new Blob([new Uint8Array(bytes)], { type: tipo });

export const nombreDeFoto = () => `${crypto.randomUUID()}_960x1280`;

/** Una persona nueva, con su perfil completo. */
export async function nuevaPersona(local: SupabaseLocal, nombre: string) {
  const persona = await entrar(local, `${crypto.randomUUID()}@demo.test`);
  await crearPerfil(persona.cliente, nombre, await idDistrito(local, "Lince")).throwOnError();
  return persona;
}

export async function nuevoAdministrador(local: SupabaseLocal, nombre = "Admin Prueba") {
  const persona = await nuevaPersona(local, nombre);
  await local.sql("insert into administradores (persona_id) values ($1)", [persona.id]);
  return persona;
}

export async function publicarAlgo({ cliente }: Persona, titulo = "Lámpara de mesa azul") {
  const { data } = await cliente
    .from("publicaciones")
    .insert({
      titulo,
      precio_centimos: 6500,
      categoria_id: "hogar",
      estado: "buen-estado",
      fotos: [nombreDeFoto()],
    })
    .select("id, codigo")
    .single()
    .throwOnError();
  return data;
}

/** `quien` le pregunta por algo a quien lo vende. Devuelve la conversación como la ve `quien`. */
export async function preguntar({ cliente }: Persona, publicacion: string, texto = "¿Sigue disponible?") {
  const { data: codigo } = await cliente
    .rpc("escribir_a_vendedor", {
      p_publicacion: publicacion, p_id: crypto.randomUUID(), p_texto: texto,
    })
    .throwOnError();
  return verConversacion({ cliente }, codigo);
}

export const verConversacion = async ({ cliente }: Pick<Persona, "cliente">, codigo: string) =>
  (await cliente.rpc("mis_conversaciones", { p_codigo: codigo }).throwOnError()).data[0];

export const decir = ({ cliente }: Persona, conversacion: string, texto = "Hola") =>
  cliente.rpc("enviar_mensaje", {
    p_conversacion: conversacion, p_id: crypto.randomUUID(), p_texto: texto,
  });
