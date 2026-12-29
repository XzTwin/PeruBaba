import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";

import { formatearCuando } from "@/lib/formato";
import type { Medida, MotivoReporte, TipoReporte } from "@/lib/reportes";
import { rutaPublicacion } from "@/lib/rutas";
import { exigirPerfil, obtenerSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import type { Database } from "@/lib/supabase/tipos";
import { leerFoto } from "@/lib/url-fotos";

/** Los administradores se nombran a mano en la base: docs/guia-supabase.md. */
export const soyAdministrador = cache(async () => {
  if (!(await obtenerSesion())) return false;
  const { data } = await (await crearClienteServidor()).rpc("soy_administrador").throwOnError();
  return data;
});

/**
 * Para las pantallas de /admin. Para los demás, esa dirección no existe. La base revisa otra vez en
 * cada consulta: sin ser administrador no devuelve nada.
 */
export async function exigirAdministrador(volver: string) {
  await exigirPerfil(volver, "perfil");
  if (!(await soyAdministrador())) notFound();
}

export const contarPendientes = cache(async () => contarPorRevisar(await crearClienteServidor()));

export async function contarPorRevisar(supabase: SupabaseClient<Database>) {
  const contar = { count: "exact", head: true } as const;
  const [verificaciones, reportes, reclamos, proximo] = await Promise.all([
    supabase.from("verificaciones").select("id", contar).eq("situacion", "pendiente").throwOnError(),
    supabase.from("reportes").select("id", contar).is("resuelto_en", null).throwOnError(),
    supabase.from("reclamos").select("id", contar).is("respuesta", null).throwOnError(),
    supabase
      .from("reclamos")
      .select("responder_hasta")
      .is("respuesta", null)
      .order("responder_hasta")
      .limit(1)
      .maybeSingle()
      .throwOnError(),
  ]);
  return {
    verificaciones: verificaciones.count ?? 0,
    reportes: reportes.count ?? 0,
    reclamos: reclamos.count ?? 0,
    /** Hasta qué día se puede responder el reclamo que vence primero. */
    vence: proximo.data?.responder_hasta ?? null,
  };
}

/** Una por una, desde la que más espera. `salto` deja para después las primeras. */
export async function obtenerPorVerificar(salto: number) {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("verificaciones")
    .select("id, foto_path, enviada_en, persona:perfiles!verificaciones_persona_id_fkey(codigo, nombre)")
    .eq("situacion", "pendiente")
    .order("enviada_en")
    .limit(100)
    .throwOnError();
  const lugar = Math.min(salto, data.length - 1);
  const esta = data[lugar];
  if (!esta) return null;

  // Solo se abre el documento que se está revisando, y el enlace vence al minuto.
  const { data: enlace } = await supabase.storage
    .from("documentos")
    .createSignedUrl(esta.foto_path!, 60);
  return {
    id: esta.id,
    persona: esta.persona,
    cuando: formatearCuando(esta.enviada_en),
    foto: enlace?.signedUrl ?? null,
    lugar,
    total: data.length,
  };
}

export type CopiaReportada = {
  /** Cómo se llamaba la persona reportada. */
  nombre: string;
  titulo?: string;
  descripcion?: string | null;
  detalle?: string | null;
  precio_centimos?: number;
  fotos?: string[];
  mensajes?: { suyo: boolean; texto: string; enviado_en: string }[];
  estrellas?: number;
  texto?: string | null;
};

const COLUMNAS_REPORTE =
  "id, tipo, objeto_id, reportado_id, motivo, detalle, copia, creado_en, medida, explicacion, resuelto_en, reportado:perfiles!reportes_reportado_id_fkey(id, codigo, nombre, creado_en, verificado_en, suspendido_en), reporta:perfiles!reportes_reporta_id_fkey(codigo, nombre)" as const;

type FilaReporte = {
  id: string;
  tipo: string;
  objeto_id: string;
  motivo: string;
  detalle: string | null;
  copia: unknown;
  creado_en: string;
  medida: string | null;
  explicacion: string | null;
  resuelto_en: string | null;
  reportado: {
    id: string;
    codigo: string;
    nombre: string;
    creado_en: string;
    verificado_en: string | null;
    suspendido_en: string | null;
  } | null;
  reporta: { codigo: string; nombre: string } | null;
};

const leerReporte = (fila: FilaReporte) => {
  const copia = fila.copia as CopiaReportada | null;
  return {
    ...fila,
    tipo: fila.tipo as TipoReporte,
    motivo: fila.motivo as MotivoReporte,
    medida: fila.medida as Medida | null,
    /** Null a los 30 días de resuelto. */
    copia,
    nombre: fila.reportado?.nombre ?? copia?.nombre ?? "Alguien que cerró su cuenta",
    cuando: formatearCuando(fila.creado_en),
  };
};
export type Reporte = ReturnType<typeof leerReporte>;

/** Los que esperan, juntando los que son de lo mismo, y los últimos resueltos. */
export async function obtenerReportes() {
  const supabase = await crearClienteServidor();
  const reportes = () => supabase.from("reportes").select(COLUMNAS_REPORTE);
  const [pendientes, resueltos] = await Promise.all([
    reportes().is("resuelto_en", null).order("creado_en").limit(200).throwOnError(),
    reportes()
      .not("resuelto_en", "is", null)
      .order("resuelto_en", { ascending: false })
      .limit(60)
      .throwOnError(),
  ]);
  const juntar = (filas: FilaReporte[]) =>
    [...Map.groupBy(filas, ({ tipo, objeto_id }) => tipo + objeto_id).values()].map((iguales) => ({
      ...leerReporte(iguales[0]),
      veces: iguales.length,
    }));
  return { pendientes: juntar(pendientes.data), resueltos: juntar(resueltos.data) };
}

export async function obtenerReporte(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await crearClienteServidor();
  const { data: fila } = await supabase
    .from("reportes")
    .select(COLUMNAS_REPORTE)
    .eq("id", id)
    .maybeSingle()
    .throwOnError();
  if (!fila) return null;

  const reporte = leerReporte(fila);
  const dueno = reporte.reportado?.id;
  const [otros, publicacion] = await Promise.all([
    dueno
      ? supabase
          .from("reportes")
          .select("id, tipo, objeto_id, motivo, detalle, creado_en, medida")
          .eq("reportado_id", dueno)
          .neq("id", id)
          .order("creado_en", { ascending: false })
          .limit(50)
          .throwOnError()
          .then(({ data }) => data)
      : [],
    // Solo si todavía se puede ver.
    reporte.tipo === "publicacion"
      ? supabase
          .from("publicaciones")
          .select("codigo, titulo")
          .eq("id", reporte.objeto_id)
          .maybeSingle()
          .throwOnError()
          .then(({ data }) => data)
      : null,
  ]);
  const esDeLoMismo = (otro: { tipo: string; objeto_id: string }) =>
    otro.tipo === reporte.tipo && otro.objeto_id === reporte.objeto_id;

  return {
    ...reporte,
    fotos: dueno ? (reporte.copia?.fotos ?? []).map((foto) => leerFoto(dueno, foto)) : [],
    rutaPublicacion: publicacion && rutaPublicacion(publicacion),
    /** Lo que contaron otras personas de lo mismo. Se resuelven juntos. */
    iguales: otros.filter((otro) => esDeLoMismo(otro) && !otro.medida),
    /** De otras cosas de la misma persona. */
    pendientesDeLaPersona: otros.filter((otro) => !esDeLoMismo(otro) && !otro.medida).length,
    medidasAntes: otros.filter(({ medida }) => medida && medida !== "ninguna").length,
  };
}
