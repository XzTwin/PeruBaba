import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { io } from "next/cache";
import { cookies } from "next/headers";

import { SUPABASE_CLAVE_PUBLICA, SUPABASE_URL } from "@/lib/entorno";

import type { Database } from "./tipos";

/** Actúa como la persona que hizo el pedido: la base aplica sus permisos. */
export async function crearClienteServidor() {
  const almacen = await cookies();
  // Revisar si una sesión venció depende de la hora: nada de lo que sigue puede
  // quedar guardado en la versión adelantada de la página.
  await io();

  return createServerClient<Database>(SUPABASE_URL, SUPABASE_CLAVE_PUBLICA, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll(nuevas) {
        try {
          for (const { name, value, options } of nuevas) almacen.set(name, value, options);
        } catch {
          // Mientras se dibuja una página no se pueden escribir cookies.
          // src/proxy.ts ya renueva la sesión antes de llegar aquí.
        }
      },
    },
  });
}

/**
 * Actúa como un visitante sin cuenta. Es el único que se puede usar dentro de
 * "use cache", porque no depende de quién pide la página.
 */
export function crearClientePublico() {
  return createClient<Database>(SUPABASE_URL, SUPABASE_CLAVE_PUBLICA, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
