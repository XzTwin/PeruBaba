import type { NextRequest } from "next/server";

import { renovarSesion } from "@/lib/supabase/renovar-sesion";

export function proxy(request: NextRequest) {
  return renovarSesion(request);
}

export const config = {
  // Todo menos los archivos estáticos.
  matcher: [
    "/((?!_next/static|_next/image|ejemplos/|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|xml)$).*)",
  ],
};
