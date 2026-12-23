import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { rutaBienvenida, rutaInterna } from "@/lib/rutas";
import { crearClienteServidor } from "@/lib/supabase/servidor";

/** Aquí vuelve la persona después de Google, o al tocar el enlace de un correo. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const volver = rutaInterna(searchParams.get("volver"));
  const codigo = searchParams.get("code");

  if (codigo) {
    const supabase = await crearClienteServidor();
    const { data, error } = await supabase.auth.exchangeCodeForSession(codigo);
    if (!error) {
      const { data: perfil } = await supabase
        .from("perfiles")
        .select("id")
        .eq("id", data.user.id)
        .maybeSingle();
      redirect(perfil ? volver : rutaBienvenida(volver));
    }
  }

  const parametros = new URLSearchParams({ error: codigo ? "enlace" : "google" });
  if (volver !== "/") parametros.set("volver", volver);
  redirect(`/entrar?${parametros}`);
}
