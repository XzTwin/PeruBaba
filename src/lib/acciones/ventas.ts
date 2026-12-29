"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";

import { avisarEnElCelular } from "@/lib/avisos/avisar";
import { etiquetaPerfil } from "@/lib/datos/perfiles";
import {
  ETIQUETA_PUBLICACIONES,
  etiquetaPublicacion,
  obtenerMiPublicacion,
} from "@/lib/datos/publicaciones";
import { obtenerSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { esquemaResena } from "@/lib/validaciones";
import { LO_COMPRE, NO_FUI_YO, PEDIR_CONFIRMACION } from "@/lib/ventas";

import { explicar, FALLA_NUESTRA, SIN_SESION, type Fallo } from "./motivos";

type Resultado = { ok: true } | Fallo;

const esquemaVenta = z.object({ codigo: z.string(), comprador: z.uuid().nullable() });

/** Pasa a vendida. Sin comprador es «Lo vendí por otro lado»; con uno, se le pide confirmar. */
export async function marcarVendida(datos: z.input<typeof esquemaVenta>): Promise<Resultado> {
  if (!(await obtenerSesion())) return SIN_SESION;
  const { data } = esquemaVenta.safeParse(datos);
  if (!data) return FALLA_NUESTRA;
  const publicacion = await obtenerMiPublicacion(data.codigo);
  if (!publicacion) return { ok: false, mensaje: "Esta publicación ya no existe." };

  const mensaje = crypto.randomUUID();
  const { error } = await (await crearClienteServidor()).rpc("marcar_vendida", {
    p_publicacion: publicacion.id,
    ...(data.comprador && {
      p_comprador: data.comprador,
      p_mensaje: mensaje,
      p_texto: PEDIR_CONFIRMACION,
    }),
  });
  if (error) {
    return explicar("marcar vendida", error, { no_disponible: "Esa persona ya cerró su cuenta." });
  }
  if (data.comprador) after(() => avisarEnElCelular(mensaje));
  updateTag(ETIQUETA_PUBLICACIONES);
  updateTag(etiquetaPublicacion(data.codigo));
  return { ok: true };
}

const esquemaRespuesta = z.object({ venta: z.uuid(), compro: z.boolean() });

/** «Sí, lo compré» o «No fui yo». Quien vende lo lee también en el chat. */
export async function responderVenta(datos: z.input<typeof esquemaRespuesta>): Promise<Resultado> {
  if (!(await obtenerSesion())) return SIN_SESION;
  const { data } = esquemaRespuesta.safeParse(datos);
  if (!data) return FALLA_NUESTRA;

  const mensaje = crypto.randomUUID();
  const { error } = await (await crearClienteServidor()).rpc("responder_venta", {
    p_venta: data.venta,
    p_compro: data.compro,
    p_mensaje: mensaje,
    p_texto: data.compro ? LO_COMPRE : NO_FUI_YO,
  });
  if (error) {
    return explicar("responder venta", error, {
      no_disponible: "Quien vende cambió esta venta. Escríbele para aclararlo.",
    });
  }
  after(() => avisarEnElCelular(mensaje));
  return { ok: true };
}

const esquemaResenar = esquemaResena.extend({ venta: z.uuid() });

export async function dejarResena(datos: z.input<typeof esquemaResenar>): Promise<Resultado> {
  if (!(await obtenerSesion())) return SIN_SESION;
  const { data } = esquemaResenar.safeParse(datos);
  if (!data) return FALLA_NUESTRA;

  const { data: codigo, error } = await (await crearClienteServidor()).rpc("dejar_resena", {
    p_venta: data.venta,
    p_estrellas: data.estrellas,
    p_texto: data.texto || undefined,
  });
  if (error) {
    return explicar("dejar reseña", error, {
      no_disponible: "Esta venta ya no se puede reseñar.",
    });
  }
  updateTag(etiquetaPerfil(codigo));
  return { ok: true };
}
