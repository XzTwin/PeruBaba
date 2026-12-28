"use client";

import { useEffect, useState } from "react";

import { pedirClienteNavegador } from "@/lib/supabase/al-usarlo";

/**
 * - apagado: se activan con un toque.
 * - bloqueado: la persona dijo que no, y solo ella puede cambiarlo en su navegador.
 * - instalar: un iPhone, que solo avisa si la app está en la pantalla de inicio.
 * - imposible: este navegador no sabe avisar.
 */
export type EstadoDeAvisos = "apagado" | "encendido" | "bloqueado" | "instalar" | "imposible";

/** Dijo «Ahora no» o los apagó: no se le vuelve a ofrecer. */
const SIN_OFRECER = "avisos-sin-ofrecer";
const AL_DIA = "avisos-al-dia";

const sabeAvisar = () =>
  "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** Las iPad recientes dicen que son una Mac, pero una Mac no tiene pantalla táctil. */
export const esIphone = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);

const buscarRegistro = () => navigator.serviceWorker.getRegistration("/");

const buscarSuscripcion = async () =>
  (await (await buscarRegistro())?.pushManager.getSubscription()) ?? null;

async function mirar(): Promise<EstadoDeAvisos> {
  if (!sabeAvisar()) return esIphone() ? "instalar" : "imposible";
  if (Notification.permission === "denied") return "bloqueado";
  const encendido = Notification.permission === "granted" && (await buscarSuscripcion());
  return encendido ? "encendido" : "apagado";
}

const leerClave = (clave: string) =>
  Uint8Array.from(atob(clave.replace(/-/g, "+").replace(/_/g, "/")), (letra) => letra.charCodeAt(0));

async function suscribir(clave: string) {
  const { pushManager } = await navigator.serviceWorker.ready;
  const applicationServerKey = leerClave(clave);
  const anterior = await pushManager.getSubscription();
  if (anterior) {
    const suya = new Uint8Array(anterior.options.applicationServerKey!);
    if (String(suya) === String(applicationServerKey)) return anterior;
    // El servidor cambió de claves: con la anterior ya no llegaría nada.
    await anterior.unsubscribe();
  }
  return pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
}

/** Desde aquí, los avisos de este navegador son de quien tiene la sesión abierta. */
async function guardar(suscripcion: PushSubscription) {
  const { endpoint, keys } = suscripcion.toJSON();
  await (await pedirClienteNavegador())
    .rpc("guardar_dispositivo", {
      p_endpoint: endpoint!,
      p_clave: keys!.p256dh,
      p_secreto: keys!.auth,
    })
    .throwOnError();
}

/** Primero el permiso: Safari solo deja pedirlo justo después de un toque. */
async function activar(clave: string): Promise<EstadoDeAvisos> {
  const permiso = await Notification.requestPermission();
  if (permiso !== "granted") return permiso === "denied" ? "bloqueado" : "apagado";
  await navigator.serviceWorker.register("/avisos.js", { updateViaCache: "none" });
  const suscripcion = await suscribir(clave);
  try {
    await guardar(suscripcion);
  } catch (error) {
    // Que no diga «activado» si el servidor no se enteró.
    await suscripcion.unsubscribe();
    throw error;
  }
  return "encendido";
}

/** Al salir de la cuenta, o al apagarlos. Aunque falle la red, aquí ya no llega nada. */
async function quitar() {
  const suscripcion = sabeAvisar() ? await buscarSuscripcion() : null;
  if (!suscripcion) return;
  await Promise.allSettled([
    pedirClienteNavegador().then((supabase) =>
      supabase.rpc("quitar_dispositivo", { p_endpoint: suscripcion.endpoint }),
    ),
    suscripcion.unsubscribe(),
  ]);
}

export async function quitarAvisosAlSalir() {
  await quitar();
  // Quien entre después decide por su cuenta.
  localStorage.removeItem(SIN_OFRECER);
}

/** Una vez por visita, por si el navegador cambió su dirección o entró otra persona. */
export async function ponerAvisosAlDia(persona: string, clave: string) {
  if (!sabeAvisar() || Notification.permission !== "granted") return;
  const marca = `${persona} ${clave}`;
  if (sessionStorage.getItem(AL_DIA) === marca || !(await buscarSuscripcion())) return;
  await guardar(await suscribir(clave));
  sessionStorage.setItem(AL_DIA, marca);
}

/** Si ya está leyendo la conversación, su aviso sobra en el celular. */
export async function cerrarAvisoDe(conversacion: string) {
  if (!sabeAvisar() || Notification.permission !== "granted") return;
  const avisos = await (await buscarRegistro())?.getNotifications({ tag: conversacion });
  avisos?.forEach((aviso) => aviso.close());
}

/** `estado` llega un instante después de abrir la pantalla: antes no se sabe. */
export function useAvisos(clave: string) {
  const [estado, setEstado] = useState<EstadoDeAvisos>();
  const [ofrecer, setOfrecer] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    mirar()
      .then((actual) => {
        setEstado(actual);
        setOfrecer(actual === "apagado" && !localStorage.getItem(SIN_OFRECER));
      })
      // Un navegador que no deja guardar nada tampoco puede avisar.
      .catch(() => setEstado("imposible"));
  }, []);

  function noOfrecer() {
    localStorage.setItem(SIN_OFRECER, "1");
    setOfrecer(false);
  }

  /** Falla si no hay internet o si el navegador no quiso. */
  async function cambiar(encender: boolean) {
    setOcupado(true);
    try {
      const nuevo = encender ? await activar(clave) : await quitar().then(() => "apagado" as const);
      setEstado(nuevo);
      if (encender) setOfrecer(nuevo === "apagado");
      else noOfrecer();
      return nuevo;
    } finally {
      setOcupado(false);
    }
  }

  return { estado, ofrecer, ocupado, cambiar, noOfrecer };
}
