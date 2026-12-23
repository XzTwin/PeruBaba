import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { SUPABASE_CLAVE_PUBLICA, SUPABASE_URL } from "@/lib/entorno";

const esCookieDeSesion = (nombre: string) =>
  nombre.startsWith("sb-") && nombre.includes("-auth-token");

/** Renueva la sesión si está por vencer y pasa las cookies nuevas a la página. */
export async function renovarSesion(request: NextRequest) {
  let respuesta = NextResponse.next({ request });

  // Quien solo está mirando no tiene sesión que renovar: nada que esperar.
  if (!request.cookies.getAll().some(({ name }) => esCookieDeSesion(name))) return respuesta;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_CLAVE_PUBLICA, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(nuevas, cabeceras) {
        for (const { name, value } of nuevas) request.cookies.set(name, value);
        respuesta = NextResponse.next({ request });
        for (const { name, value, options } of nuevas) {
          respuesta.cookies.set(name, value, options);
        }
        for (const [clave, valor] of Object.entries(cabeceras)) {
          respuesta.headers.set(clave, valor);
        }
      },
    },
  });

  // No poner código entre crear el cliente y esta línea: es la que renueva.
  await supabase.auth.getClaims();

  return respuesta;
}
