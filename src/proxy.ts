import type { NextRequest } from "next/server";

import { renovarSesion } from "@/lib/supabase/renovar-sesion";

export function proxy(request: NextRequest) {
  return renovarSesion(request);
}

export const config = {
  // Todo menos los archivos estáticos y lo que no usa la sesión.
  matcher: [
    "/((?!_next/static|_next/image|api/|avisos.js|ejemplos/|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|xml)$).*)",
  ],
};
