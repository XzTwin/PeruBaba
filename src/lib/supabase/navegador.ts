import { createBrowserClient } from "@supabase/ssr";

import { SUPABASE_CLAVE_PUBLICA, SUPABASE_URL } from "@/lib/entorno";

import type { Database } from "./tipos";

/** Para componentes de cliente: entrar, subir fotos y, más adelante, el chat. */
export function crearClienteNavegador() {
  return createBrowserClient<Database>(SUPABASE_URL, SUPABASE_CLAVE_PUBLICA);
}
