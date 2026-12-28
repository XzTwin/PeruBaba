"use server";

import { refresh } from "next/cache";

import { obtenerSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";

export async function cambiarAvisosPorCorreo(encendido: boolean) {
  const sesion = await obtenerSesion();
  if (!sesion || typeof encendido !== "boolean") return { ok: false };
  const { error } = await (await crearClienteServidor())
    .from("perfiles_privados")
    .update({ avisos_correo: encendido })
    .eq("id", sesion.id);
  if (error) {
    console.error("cambiar avisos por correo", error);
    return { ok: false };
  }
  refresh();
  return { ok: true };
}
