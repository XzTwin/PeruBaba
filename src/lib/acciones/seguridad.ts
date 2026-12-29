"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { obtenerSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { esquemaReporte } from "@/lib/validaciones";

import { explicar, FALLA_NUESTRA, SIN_SESION, type Fallo } from "./motivos";

type Resultado = { ok: true } | Fallo;

const esquemaObjeto = z.object({
  tipo: z.enum(["publicacion", "persona", "chat", "resena"]),
  objeto: z.uuid(),
});

/** Queda para un administrador. De un chat, la base copia ella misma los últimos mensajes. */
export async function reportar(
  objeto: z.input<typeof esquemaObjeto>,
  datos: z.input<typeof esquemaReporte>,
): Promise<Resultado> {
  if (!(await obtenerSesion())) return SIN_SESION;
  const reportado = esquemaObjeto.safeParse(objeto).data;
  const reporte = esquemaReporte.safeParse(datos).data;
  if (!reportado || !reporte) return FALLA_NUESTRA;

  const { error } = await (await crearClienteServidor()).rpc("reportar", {
    p_tipo: reportado.tipo,
    p_objeto: reportado.objeto,
    p_motivo: reporte.motivo,
    p_detalle: reporte.detalle || undefined,
  });
  if (error) {
    return explicar("reportar", error, { no_disponible: "Eso que quieres reportar ya no está." });
  }
  return { ok: true };
}

/** Desde ahí ninguno de los dos puede escribirle al otro. No se le avisa a nadie. */
export async function bloquear(personaId: string, bloqueada = true): Promise<Resultado> {
  if (!(await obtenerSesion())) return SIN_SESION;
  const { data: id } = z.uuid().safeParse(personaId);
  if (!id) return FALLA_NUESTRA;

  const bloqueos = (await crearClienteServidor()).from("bloqueos");
  const { error } = bloqueada
    ? await bloqueos.insert({ bloqueado_id: id })
    : await bloqueos.delete().eq("bloqueado_id", id);
  // 23505: ya estaba bloqueada. Es lo que quería.
  if (error && error.code !== "23505") return explicar("bloquear", error);
  refresh();
  return { ok: true };
}
