"use server";

import { updateTag } from "next/cache";
import { z } from "zod";

import { etiquetaPerfil } from "@/lib/datos/perfiles";
import { VERSION_LEGAL } from "@/lib/legal";
import { obtenerMiPerfil, obtenerSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { erroresPorCampo, esquemaPerfil, type ErroresPerfil } from "@/lib/validaciones";

export type ResultadoPerfil =
  | { ok: true }
  | { ok: false; mensaje?: string; errores?: ErroresPerfil };

const SIN_SESION = "Tu sesión se cerró. Vuelve a entrar para guardar.";
const FALLA_NUESTRA = "No pudimos guardar. Espera un momento y vuelve a intentar.";

/** La ruta que devolvió Supabase al subir la foto, siempre en la carpeta propia. */
const esquemaFoto = (usuarioId: string) =>
  z.string().regex(new RegExp(`^${usuarioId}/[0-9a-f-]{36}\\.(webp|jpg)$`));

export async function crearPerfil(datos: {
  nombre: string;
  distritoId: string;
  fotoPath?: string;
}): Promise<ResultadoPerfil> {
  const sesion = await obtenerSesion();
  if (!sesion) return { ok: false, mensaje: SIN_SESION };

  const perfil = esquemaPerfil.safeParse(datos);
  if (!perfil.success) return { ok: false, errores: erroresPorCampo(perfil.error) };

  const supabase = await crearClienteServidor();
  const { data: codigo, error } = await supabase.rpc("crear_mi_perfil", {
    p_nombre: perfil.data.nombre,
    p_distrito_id: perfil.data.distritoId,
    p_terminos_version: VERSION_LEGAL,
  });
  if (error) {
    console.error("crear_mi_perfil", error);
    return { ok: false, mensaje: FALLA_NUESTRA };
  }

  // La cuenta ya existe. Si la foto falla, se puede poner después desde el perfil.
  const foto = esquemaFoto(sesion.id).safeParse(datos.fotoPath);
  if (foto.success) {
    await supabase.from("perfiles").update({ foto_path: foto.data }).eq("id", sesion.id);
  }
  updateTag(etiquetaPerfil(codigo));
  return { ok: true };
}

export async function editarPerfil(datos: {
  nombre: string;
  distritoId: string;
  /** Texto: foto nueva. null: quitarla. Sin definir: dejar la que está. */
  fotoPath?: string | null;
}): Promise<ResultadoPerfil> {
  const anterior = await obtenerMiPerfil();
  if (!anterior) return { ok: false, mensaje: SIN_SESION };

  const perfil = esquemaPerfil.safeParse(datos);
  if (!perfil.success) return { ok: false, errores: erroresPorCampo(perfil.error) };
  const foto = esquemaFoto(anterior.id).nullish().safeParse(datos.fotoPath);
  if (!foto.success) return { ok: false, mensaje: FALLA_NUESTRA };

  const supabase = await crearClienteServidor();
  const { error } = await supabase
    .from("perfiles")
    .update({
      nombre: perfil.data.nombre,
      distrito_id: perfil.data.distritoId,
      ...(foto.data !== undefined && { foto_path: foto.data }),
    })
    .eq("id", anterior.id);
  if (error) {
    console.error("editar perfil", error);
    return { ok: false, mensaje: FALLA_NUESTRA };
  }

  if (foto.data !== undefined && anterior.foto_path) {
    await supabase.storage.from("avatares").remove([anterior.foto_path]);
  }
  updateTag(etiquetaPerfil(anterior.codigo));
  return { ok: true };
}

/** "Quiero vender": un toque, sin formularios. */
export async function activarVentas(): Promise<{ ok: boolean }> {
  const perfil = await obtenerMiPerfil();
  if (!perfil) return { ok: false };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("activar_ventas");
  if (error) {
    console.error("activar_ventas", error);
    return { ok: false };
  }
  updateTag(etiquetaPerfil(perfil.codigo));
  return { ok: true };
}
