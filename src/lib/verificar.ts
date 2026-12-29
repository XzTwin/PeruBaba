import "server-only";

import { createHmac } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";
import { after } from "next/server";

import { avisarA } from "./avisos/avisar";
import type { Database } from "./supabase/tipos";
import { RECHAZOS, type Rechazo } from "./verificaciones";

/** Sin la clave no se reconoce un DNI repetido: la app no ofrece verificarse. */
export const hayVerificacion = () => (process.env.DNI_SECRETO ?? "").length >= 32;

/**
 * Una marca del número que no permite conocerlo. Con un cálculo común bastaría probar los cien
 * millones de números posibles: por eso lleva una clave que solo tiene el servidor.
 */
const marcar = (dni: string) =>
  createHmac("sha256", process.env.DNI_SECRETO!).update(`dni:${dni}`).digest("hex");

/**
 * La única puerta al sello Verificado. Hoy la abre un administrador que leyó el DNI. Un servicio
 * de verificación entraría por aquí mismo: `pedirVerificacion` lo consulta y pasa su respuesta,
 * con el cliente de servicio en lugar de la sesión de un administrador.
 *
 * Guarda el resultado, borra la foto y le escribe a la persona. Devuelve de quién era.
 */
export async function resolverVerificacion(
  supabase: SupabaseClient<Database>,
  id: string,
  resultado: { dni: string } | { rechazo: Rechazo },
) {
  const { data: pedido } = await supabase
    .from("verificaciones")
    .select("persona:perfiles!verificaciones_persona_id_fkey(id, codigo, nombre)")
    .eq("id", id)
    .maybeSingle()
    .throwOnError();
  // Cerró su cuenta o se arrepintió mientras la miraban.
  if (!pedido) return { error: { message: "ya_resuelto" } };

  const { data: foto, error } = await supabase.rpc("resolver_verificacion", {
    p_verificacion: id,
    ...("dni" in resultado ? { p_huella: marcar(resultado.dni) } : { p_motivo: resultado.rechazo }),
  });
  if (error) return { error };

  // Si justo ahora falla, la borra la limpieza de cada día.
  const borrada = await supabase.storage.from("documentos").remove([foto]);
  if (borrada.error) console.error("borrar documento", borrada.error);

  after(() =>
    avisarA(pedido.persona.id, `verificacion-${id}`, (nombre) =>
      "dni" in resultado
        ? {
            asunto: "Ya tienes el sello Verificado",
            parrafos: [
              `Hola, ${nombre}. Comparamos tu nombre con tu DNI y ya se ve el sello Verificado en tu perfil.`,
              "Borramos la foto de tu DNI.",
            ],
            boton: { texto: "Ver mi perfil", ruta: "/perfil" },
          }
        : {
            asunto: "No pudimos verificar tu identidad",
            parrafos: [
              `Hola, ${nombre}. ${RECHAZOS[resultado.rechazo].explica}`,
              "Borramos la foto que enviaste.",
            ],
            boton: { texto: "Ver qué puedo hacer", ruta: "/perfil/verificacion" },
          },
    ),
  );
  return { persona: pedido.persona };
}
