"use server";

import { refresh, updateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";

import { avisarA } from "@/lib/avisos/avisar";
import { enviarCorreosDeReclamos } from "@/lib/avisos/reclamos";
import type { CopiaReportada } from "@/lib/datos/administrar";
import { etiquetaPerfil } from "@/lib/datos/perfiles";
import { ETIQUETA_PUBLICACIONES } from "@/lib/datos/publicaciones";
import { obtenerSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { esquemaDni, esquemaMedida, esquemaRespuesta } from "@/lib/validaciones";
import { esRechazo } from "@/lib/verificaciones";
import { hayVerificacion, resolverVerificacion } from "@/lib/verificar";

import { explicar, FALLA_NUESTRA, SIN_SESION, type Fallo } from "./motivos";

type Resultado = { ok: true } | Fallo;

// Quién puede hacer cada cosa lo decide la base: `soy_administrador()` está dentro de cada función.
const PROPIOS = {
  ya_resuelto: "Ya lo resolvió alguien, o esa persona lo retiró. Actualiza la página.",
  dni_repetido:
    "Ese DNI ya verificó otra cuenta, o es de una cuenta suspendida. Recházalo con «Ese DNI ya verificó otra cuenta».",
};

/** Con el número se da el sello; con un motivo, no pasa. */
export async function revisarDni(
  verificacion: string,
  resultado: { dni: string } | { motivo: string },
): Promise<Resultado> {
  if (!(await obtenerSesion())) return SIN_SESION;
  const { data: id } = z.uuid().safeParse(verificacion);
  if (!id || !hayVerificacion()) return FALLA_NUESTRA;

  let decision: Parameters<typeof resolverVerificacion>[2];
  if ("dni" in resultado) {
    const dni = esquemaDni.safeParse(resultado.dni);
    if (!dni.success) return { ok: false, mensaje: dni.error.issues[0].message };
    decision = { dni: dni.data };
  } else {
    if (!esRechazo(resultado.motivo)) return { ok: false, mensaje: "Elige por qué no pasa." };
    decision = { rechazo: resultado.motivo };
  }

  const { error, persona } = await resolverVerificacion(await crearClienteServidor(), id, decision);
  if (error) return explicar("revisar DNI", error, PROPIOS);
  updateTag(etiquetaPerfil(persona.codigo));
  refresh();
  return { ok: true };
}

/** Lo que se le escribe a la persona según lo que se decidió. */
const AVISOS = {
  publicacion: {
    asunto: "Retiramos una de tus publicaciones",
    hecho: ({ titulo }: CopiaReportada) => `retiramos tu publicación «${titulo}»`,
    boton: { texto: "Ver mis publicaciones", ruta: "/perfil" },
  },
  resena: {
    asunto: "Retiramos una reseña que escribiste",
    hecho: () => "retiramos una reseña que escribiste",
    boton: { texto: "Ver mis reseñas", ruta: "/perfil/ventas" },
  },
  cuenta: {
    asunto: "Suspendimos tu cuenta",
    hecho: () => "suspendimos tu cuenta. No puedes publicar ni escribir mensajes",
    boton: { texto: "Ver mi cuenta", ruta: "/perfil" },
  },
};

async function buscarReporte(reporte: string) {
  const { data: id } = z.uuid().safeParse(reporte);
  if (!id) return null;
  const { data } = await (await crearClienteServidor())
    .from("reportes")
    .select("id, tipo, reportado_id, copia, medida")
    .eq("id", id)
    .maybeSingle()
    .throwOnError();
  return data;
}

export async function resolverReporte(
  reporte: string,
  datos: z.input<typeof esquemaMedida>,
): Promise<Resultado> {
  if (!(await obtenerSesion())) return SIN_SESION;
  const decision = esquemaMedida.safeParse(datos).data;
  const fila = await buscarReporte(reporte);
  if (!decision || !fila) return FALLA_NUESTRA;

  const { medida } = decision;
  const explicacion = medida === "ninguna" ? undefined : decision.explicacion;
  const { data: perfil, error } = await (await crearClienteServidor()).rpc("resolver_reporte", {
    p_reporte: fila.id,
    p_medida: medida,
    p_explicacion: explicacion,
  });
  if (error) return explicar("resolver reporte", error, PROPIOS);

  if (medida !== "ninguna") {
    if (perfil) updateTag(etiquetaPerfil(perfil));
    updateTag(ETIQUETA_PUBLICACIONES);
    const { asunto, hecho, boton } =
      AVISOS[medida === "suspender" ? "cuenta" : fila.tipo === "resena" ? "resena" : "publicacion"];
    const { reportado_id } = fila;
    if (reportado_id) {
      after(() =>
        avisarA(reportado_id, `${medida}-${fila.id}`, (nombre) => ({
          asunto,
          parrafos: [
            `Hola, ${nombre}. Alguien nos avisó, lo revisamos y ${hecho(fila.copia as CopiaReportada)}.`,
            `Motivo: ${explicacion}`,
            "Si crees que nos equivocamos, ahí mismo puedes pedir que lo revisemos.",
          ],
          boton,
        })),
      );
    }
  }
  refresh();
  return { ok: true };
}

export async function deshacerMedida(reporte: string): Promise<Resultado> {
  if (!(await obtenerSesion())) return SIN_SESION;
  const fila = await buscarReporte(reporte);
  if (!fila) return FALLA_NUESTRA;
  const { data: perfil, error } = await (await crearClienteServidor()).rpc("deshacer_medida", {
    p_reporte: fila.id,
  });
  if (error) return explicar("deshacer medida", error, PROPIOS);

  if (perfil) updateTag(etiquetaPerfil(perfil));
  updateTag(ETIQUETA_PUBLICACIONES);
  const { reportado_id } = fila;
  if (reportado_id) {
    after(() =>
      avisarA(reportado_id, `deshacer-${fila.id}`, (nombre) =>
        fila.medida === "suspender"
          ? {
              asunto: "Tu cuenta vuelve a estar activa",
              parrafos: [
                `Hola, ${nombre}. Revisamos tu caso y ya puedes usar tu cuenta otra vez.`,
                "Lo que tenías a la venta quedó en pausa: tú decides qué vuelve.",
              ],
              boton: { texto: "Ver mi cuenta", ruta: "/perfil" },
            }
          : {
              asunto: "Revisamos tu caso",
              parrafos: [
                `Hola, ${nombre}. Lo revisamos otra vez y ya se ve de nuevo lo que habíamos retirado.`,
              ],
              boton: { texto: "Ver mi cuenta", ruta: "/perfil" },
            },
      ),
    );
  }
  refresh();
  return { ok: true };
}

/** Queda en la hoja y sale por correo. No se puede cambiar: es lo que recibió la persona. */
export async function responderReclamo(reclamo: string, respuesta: string): Promise<Resultado> {
  if (!(await obtenerSesion())) return SIN_SESION;
  const { data: id } = z.uuid().safeParse(reclamo);
  const { data: texto } = esquemaRespuesta.safeParse(respuesta);
  if (!id || !texto) return FALLA_NUESTRA;

  const { error } = await (await crearClienteServidor()).rpc("responder_reclamo", {
    p_reclamo: id,
    p_respuesta: texto,
  });
  if (error) return explicar("responder reclamo", error, PROPIOS);
  // Se espera: así la hoja ya dice si el correo salió.
  await enviarCorreosDeReclamos().catch((falla) => console.error("correos de reclamos", falla));
  refresh();
  return { ok: true };
}
