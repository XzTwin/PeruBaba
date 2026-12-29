import { useSyncExternalStore } from "react";

import { pedirClienteNavegador } from "@/lib/supabase/al-usarlo";

/**
 * Lo que pasa con los mensajes mientras la app está abierta. Una sola conexión por pestaña,
 * compartida por el contador del menú, la lista y la conversación.
 *
 * El tiempo real puede cortarse: un celular duerme la pestaña, una red bloquea la conexión.
 * Por eso cada vez que se conecta, o que alguien vuelve a la app, llega un «revisar»: es el
 * momento de pedir a la base lo que faltó. Y si no hay conexión, llega cada 15 segundos.
 * Todo lo que falla aquí se vuelve a intentar solo.
 */
export type AvisoDeChat =
  | { evento: "revisar" }
  | {
      evento: "mensaje";
      conversacion: string;
      id: string;
      numero: number;
      mio: boolean;
      texto: string;
      enviado: string;
    }
  | { evento: "visto"; conversacion: string; mio: boolean; hasta: number }
  /** La marcaron como vendida, la confirmaron o la reseñaron. */
  | { evento: "venta"; conversacion: string };

const REVISAR_SIN_CONEXION = 15_000;
/** Con la app escondida, los avisos del celular hacen el trabajo y la conexión se cierra. */
const ESPERA_ESCONDIDA = 60_000;

const oyentes = new Set<(aviso: AvisoDeChat) => void>();
const contadores = new Set<() => void>();
let sinLeer = 0;
let abierta: string | null = null;
let encendida = false;
let conectada = false;
/** Cierra el canal. Null si no hay ninguno. */
let cerrar: (() => void) | null = null;

const avisar = (aviso: AvisoDeChat) => {
  for (const oyente of oyentes) oyente(aviso);
};

function ponerSinLeer(cuantos: number) {
  sinLeer = cuantos;
  for (const contar of contadores) contar();
}

async function revisar() {
  avisar({ evento: "revisar" });
  const supabase = await pedirClienteNavegador().catch(() => null);
  const respuesta = await supabase?.rpc("mis_mensajes_sin_leer");
  if (typeof respuesta?.data === "number") ponerSinLeer(respuesta.data);
}

async function conectar() {
  if (cerrar) return;
  const supabase = await pedirClienteNavegador().catch(() => null);
  if (!supabase) return;
  const { data } = await supabase.auth.getSession();
  if (!data.session || cerrar || document.hidden) return;

  const canal = supabase
    .channel(`persona:${data.session.user.id}`, { config: { private: true } })
    .on("broadcast", { event: "mensaje" }, ({ payload }) => {
      const { conversacion, id, numero, mio, texto, enviado_en: enviado } = payload;
      // El de la conversación que está mirando se marca leído solo: el contador no parpadea.
      if (mio || conversacion !== abierta) ponerSinLeer(payload.sin_leer);
      avisar({ evento: "mensaje", conversacion, id, numero, mio, texto, enviado });
    })
    .on("broadcast", { event: "visto" }, ({ payload }) => {
      ponerSinLeer(payload.sin_leer);
      avisar({ evento: "visto", conversacion: payload.conversacion, mio: payload.mio, hasta: payload.hasta });
    })
    .on("broadcast", { event: "venta" }, ({ payload }) => {
      avisar({ evento: "venta", conversacion: payload.conversacion });
    })
    .subscribe((estado) => {
      conectada = estado === "SUBSCRIBED";
      if (conectada) void revisar();
    });
  cerrar = () => {
    cerrar = null;
    conectada = false;
    void supabase.removeChannel(canal);
  };
}

/** Sin supabase-js: a quien solo mira no se le descarga nada del chat. */
const haySesion = () => /(?:^|;\s*)sb-[^=;]*-auth-token/.test(document.cookie);

function encender() {
  if (encendida || !haySesion()) return;
  encendida = true;

  let espera: ReturnType<typeof setTimeout> | undefined;
  document.addEventListener("visibilitychange", () => {
    clearTimeout(espera);
    if (document.hidden) espera = setTimeout(() => cerrar?.(), ESPERA_ESCONDIDA);
    else if (conectada) void revisar();
    else void conectar();
  });
  window.addEventListener("online", () => void conectar());
  setInterval(() => {
    if (conectada || document.hidden) return;
    void conectar();
    void revisar();
  }, REVISAR_SIN_CONEXION);
  // Primero la página y sus fotos; el chat no les quita internet.
  if (document.readyState === "complete") void conectar();
  else window.addEventListener("load", () => void conectar(), { once: true });
}

/** Devuelve cómo dejar de escuchar. Si ya hay conexión, empieza con un «revisar». */
export function escucharChat(oyente: (aviso: AvisoDeChat) => void) {
  oyentes.add(oyente);
  encender();
  if (conectada) oyente({ evento: "revisar" });
  return () => void oyentes.delete(oyente);
}

/** La conversación que la persona tiene delante. */
export function abrirConversacion(codigo: string) {
  abierta = codigo;
  return () => {
    if (abierta === codigo) abierta = null;
  };
}

function contar(alCambiar: () => void) {
  contadores.add(alCambiar);
  encender();
  return () => void contadores.delete(alCambiar);
}

/** Cuántos mensajes le faltan leer, en todas sus conversaciones. */
export const useSinLeer = () => useSyncExternalStore(contar, () => sinLeer, () => 0);
