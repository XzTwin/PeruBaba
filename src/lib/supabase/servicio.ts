import "server-only";

import { createClient } from "@supabase/supabase-js";

import { SUPABASE_URL } from "@/lib/entorno";

import type { Database } from "./tipos";

/**
 * Pasa por encima de los permisos de cada persona. Es solo para lo que el servidor hace por
 * su cuenta, como avisar de un mensaje: nunca para responder a lo que alguien pide.
 */
export const crearClienteDeServicio = () =>
  createClient<Database>(SUPABASE_URL, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
