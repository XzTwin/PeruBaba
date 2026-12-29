import "server-only";

import { createHash } from "node:crypto";

import { URL_SITIO } from "@/lib/marca";
import { rutaConversacion } from "@/lib/rutas";
import { crearClienteDeServicio } from "@/lib/supabase/servicio";

import { clavesDePush, cuentaDeCorreo, SERVIDOR_DE_PRUEBA } from "./entorno";
import { redactarNota, type Correo, type Nota } from "./plantilla";
import { redactarCorreo, type SinLeer } from "./redactar-correo";
import { cifrar, esServicioDeAvisos, firmar, type Claves, type Dispositivo } from "./web-push";

/** A quien tiene la conversación abierta no hay que avisarle: en este rato ya lo leyó. */
const ESPERA = 3_000;
const LARGO_DEL_AVISO = 200;
/** Si el servicio de correo falla tantas veces, el resto espera a la próxima vuelta. */
const FALLAS_SEGUIDAS = 3;

/** No contestar es lo mismo que fallar, y no debe cortar los avisos que siguen. */
const sinRespuesta = () => new Response(null, { status: 503 });

/** Avisa en los celulares de quien recibe un mensaje. Si falla, queda el correo. */
export async function avisarEnElCelular(mensajeId: string) {
  const claves = clavesDePush();
  if (!claves) return;
  try {
    await new Promise((listo) => setTimeout(listo, ESPERA));
    const supabase = crearClienteDeServicio();
    const { data: equipos } = await supabase
      .rpc("avisos_de_mensaje", { p_mensaje: mensajeId })
      .throwOnError();
    await Promise.all(
      equipos.map(async ({ de, titulo, texto, conversacion, ...equipo }) => {
        const estado = await entregar(equipo, claves, {
          titulo: `${de} · ${titulo}`,
          cuerpo: texto.length > LARGO_DEL_AVISO ? `${texto.slice(0, LARGO_DEL_AVISO - 1)}…` : texto,
          ruta: rutaConversacion(conversacion),
          etiqueta: conversacion,
        });
        // Desinstaló el navegador o quitó el permiso.
        if (estado === 404 || estado === 410) {
          await supabase.from("dispositivos").delete().eq("endpoint", equipo.endpoint);
        } else if (estado >= 400) console.error("aviso en el celular", estado);
      }),
    );
  } catch (error) {
    console.error("avisos en el celular", error);
  }
}

/** Lo que recibe public/avisos.js. */
type Aviso = { titulo: string; cuerpo: string; ruta: string; etiqueta: string };

async function entregar(equipo: Dispositivo, claves: Claves, aviso: Aviso) {
  const { endpoint } = equipo;
  const dePrueba = SERVIDOR_DE_PRUEBA && endpoint.startsWith(`${SERVIDOR_DE_PRUEBA}/`);
  if (!dePrueba && !esServicioDeAvisos(endpoint)) return 404;
  const { status } = await fetch(endpoint, {
    method: "POST",
    headers: {
      authorization: firmar(endpoint, claves, URL_SITIO),
      "content-encoding": "aes128gcm",
      "content-type": "application/octet-stream",
      // Si el celular está apagado, lo guardan un día. Y de cada conversación, solo el último.
      ttl: String(24 * 60 * 60),
      urgency: "high",
      topic: aviso.etiqueta,
    },
    body: new Uint8Array(cifrar(JSON.stringify(aviso), equipo)),
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  }).catch(sinRespuesta);
  return status;
}

/** Los correos a quienes dejaron mensajes sin leer. Lo llama un reloj cada pocos minutos. */
export async function enviarCorreos() {
  const cuenta = cuentaDeCorreo();
  if (!cuenta) return 0;
  const supabase = crearClienteDeServicio();
  const { data: filas } = await supabase
    .rpc("correos_pendientes", { p_minutos: Number(process.env.MINUTOS_PARA_CORREO || 10) })
    .throwOnError();

  let enviados = 0;
  let fallas = 0;
  for (const suyas of Map.groupBy(filas, ({ persona_id }) => persona_id).values()) {
    const [{ persona_id, correo, nombre }] = suyas;
    const pendientes: SinLeer[] = suyas.map(({ sin_leer, ...fila }) => ({ ...fila, cuantos: sin_leer }));
    const respuesta = await mandarCorreo(cuenta, {
      para: correo,
      ...redactarCorreo(nombre, pendientes, URL_SITIO),
      intento: nombrarIntento(suyas),
    });
    // Nos pasamos del límite, o el servicio falla: ese correo se intenta en la próxima vuelta.
    if (respuesta.status === 429 || respuesta.status >= 500) {
      console.error("correos de mensajes", respuesta.status);
      if (respuesta.status === 429 || ++fallas === FALLAS_SEGUIDAS) break;
      continue;
    }
    fallas = 0;
    // Un correo rechazado, por ejemplo porque la dirección no existe, tampoco se repite.
    if (respuesta.ok) enviados++;
    else console.error("correo de mensajes", respuesta.status, await respuesta.text());
    await supabase
      .rpc("anotar_correo", {
        p_persona: persona_id,
        p_conversaciones: suyas.map((fila) => fila.conversacion_id),
      })
      .throwOnError();
  }
  return enviados;
}

/**
 * Resend no envía dos correos con el mismo nombre en un día: si algo falla justo después de
 * enviar uno, el próximo intento no lo repite. Cambia cuando la persona lee y le escriben de nuevo.
 */
const nombrarIntento = (filas: { conversacion: string; primero: number }[]) =>
  createHash("sha256")
    .update(filas.map(({ conversacion, primero }) => `${conversacion}-${primero}`).join())
    .digest("hex");

/**
 * Un correo corto a una persona, y a los administradores si no se dice a quién. `intento` es su
 * nombre único: así no sale dos veces.
 */
export async function avisarA(
  personaId: string | null,
  intento: string,
  redactar: (nombre: string) => Nota,
) {
  const cuenta = cuentaDeCorreo();
  if (!cuenta) return;
  try {
    const { data: personas } = await crearClienteDeServicio()
      .rpc("correos_para_avisar", personaId ? { p_persona: personaId } : {})
      .throwOnError();
    for (const { persona_id, correo, nombre } of personas) {
      const nota = redactarNota(redactar(nombre.split(" ")[0]), URL_SITIO);
      const { ok, status } = await mandarCorreo(cuenta, {
        para: correo,
        ...nota,
        intento: `${intento}-${persona_id}`,
      });
      if (!ok) console.error("correo", intento, status);
    }
  } catch (error) {
    console.error("correo", intento, error);
  }
}

export function mandarCorreo(
  { clave, remitente }: NonNullable<ReturnType<typeof cuentaDeCorreo>>,
  correo: Correo & { para: string; intento: string },
) {
  const servicio = SERVIDOR_DE_PRUEBA ? `${SERVIDOR_DE_PRUEBA}/resend` : "https://api.resend.com";
  return fetch(`${servicio}/emails`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${clave}`,
      "content-type": "application/json",
      "idempotency-key": correo.intento,
    },
    body: JSON.stringify({
      from: remitente,
      to: correo.para,
      subject: correo.asunto,
      text: correo.texto,
      html: correo.html,
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(sinRespuesta);
}
