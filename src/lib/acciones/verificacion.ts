"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { obtenerMiVerificacion } from "@/lib/datos/verificacion";
import { obtenerMiPerfil } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { hayVerificacion } from "@/lib/verificar";

import { explicar, FALLA_NUESTRA, SIN_SESION, type Fallo } from "./motivos";

type Resultado = { ok: true } | Fallo;

/**
 * La foto ya está en el almacén privado. Queda esperando a un administrador. Con un servicio de
 * verificación, aquí se le consultaría para llamar a `resolverVerificacion` en el momento.
 */
export async function pedirVerificacion(foto: string): Promise<Resultado> {
  const perfil = await obtenerMiPerfil();
  if (!perfil) return SIN_SESION;
  const { data: ruta } = z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/).safeParse(foto);
  if (!ruta || !hayVerificacion()) return FALLA_NUESTRA;

  const { error } = await (await crearClienteServidor()).rpc("pedir_verificacion", { p_foto: ruta });
  // 23505: ya había enviado una y todavía no la revisan. Es lo que quería.
  if (error && error.code !== "23505") {
    return explicar("pedir verificación", error, {
      no_disponible: "La foto no terminó de subir. Vuelve a intentar.",
    });
  }
  refresh();
  return { ok: true };
}

/** Se arrepintió: no queda ni la foto. */
export async function cancelarVerificacion(): Promise<Resultado> {
  const mia = await obtenerMiVerificacion();
  if (mia?.situacion !== "pendiente") return { ok: true };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("cancelar_verificacion");
  if (error) return explicar("cancelar verificación", error);
  await supabase.storage.from("documentos").remove([mia.foto_path!]);
  refresh();
  return { ok: true };
}
