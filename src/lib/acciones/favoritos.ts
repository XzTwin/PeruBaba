"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { obtenerSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";

export async function cambiarFavorito(publicacionId: string, guardar: boolean) {
  const id = z.uuid().safeParse(publicacionId);
  if (!id.success || !(await obtenerSesion())) return { ok: false };

  const favoritos = (await crearClienteServidor()).from("favoritos");
  const { error } = guardar
    ? await favoritos.insert({ publicacion_id: id.data })
    : await favoritos.delete().eq("publicacion_id", id.data);
  // 23505: ya estaba guardada. Es lo que quería.
  if (error && error.code !== "23505") {
    console.error("cambiar favorito", error);
    return { ok: false };
  }
  // Para que al volver a Favoritos la lista ya esté al día.
  refresh();
  return { ok: true };
}
