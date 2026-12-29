"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import { enviarMensaje } from "@/lib/acciones/mensajes";
import { cerrarAvisoDe } from "@/lib/avisos/este-equipo";
import { pedirClienteNavegador } from "@/lib/supabase/al-usarlo";

import { abrirConversacion, escucharChat, type AvisoDeChat } from "./conexion";
import { pedirConversaciones, pedirMensajes, type Conversacion } from "./conversaciones";
import { buscarHueco, unirMensajes, type Mensaje } from "./mensajes";
import { cambiarPorEnviar, usePorEnviar, type PorEnviar } from "./por-enviar";

const SIN_INTERNET = { ok: false as const, mensaje: "Revisa tu internet." };

/** El aviso en tiempo real, o la página al recargar, puede traerlo antes que la respuesta. */
const sinLosQueLlegaron = (lista: PorEnviar[], mensajes: Mensaje[]) =>
  lista.filter((pendiente) => !mensajes.some(({ id }) => id === pendiente.id));

/**
 * Todo lo que pasa en una conversación abierta. Lo que llega en tiempo real se suma a lo que
 * ya está; si falta alguno en medio, se le pide a la base.
 */
export function useConversacion(inicial: Conversacion, primeros: Mensaje[], yo: string) {
  const [conversacion, setConversacion] = useState(inicial);
  const [mensajes, setMensajes] = useState(primeros);
  /** Hasta qué número leyó quien está mirando. */
  const leidos = useRef(inicial.mensajes - inicial.sinLeer);

  const { id, codigo } = inicial;
  const porEnviar = usePorEnviar(codigo);
  const ultimo = mensajes.at(-1)!.numero;
  const hueco = buscarHueco(mensajes, conversacion.mensajes);
  const faltan = sinLosQueLlegaron(porEnviar, mensajes);
  const hayDeMas = faltan.length < porEnviar.length;

  function agregar(...nuevos: Mensaje[]) {
    // Quien escribe ya leyó lo anterior: no hay nada que marcar.
    for (const { mio, numero } of nuevos) {
      if (mio) leidos.current = Math.max(leidos.current, numero);
    }
    setMensajes((previos) => unirMensajes(previos, nuevos));
  }

  const anotarVisto = (hasta: number) =>
    setConversacion((previa) => ({
      ...previa,
      leidosPorLaOtra: Math.max(previa.leidosPorLaOtra, hasta),
    }));

  /** Vuelve a pedir con quién habla, por qué cosa y cómo va su venta. */
  const actualizar = () =>
    pedirClienteNavegador()
      .then((supabase) => pedirConversaciones(supabase, codigo))
      .then(([actual]) => actual && setConversacion(actual))
      .catch(() => {});

  /** Pide lo que falta. Si no puede, el próximo «revisar» lo intenta otra vez. */
  const rellenar = useEffectEvent(() => {
    if (hueco === null) return;
    pedirClienteNavegador()
      .then((supabase) => pedirMensajes(supabase, { conversacion: id, yo, desde: hueco }))
      .then((nuevos) => agregar(...nuevos))
      .catch(() => {});
  });

  const marcarLeidos = useEffectEvent(async () => {
    if (document.hidden) return;
    void cerrarAvisoDe(codigo);
    if (leidos.current >= ultimo) return;
    const antes = leidos.current;
    leidos.current = ultimo;
    try {
      const supabase = await pedirClienteNavegador();
      await supabase.rpc("marcar_leidos", { p_conversacion: id, p_hasta: ultimo }).throwOnError();
    } catch {
      leidos.current = antes;
    }
  });

  const revisar = useEffectEvent(() => {
    void marcarLeidos();
    rellenar();
    void actualizar();
  });

  const alLlegar = useEffectEvent((aviso: AvisoDeChat) => {
    if (aviso.evento === "revisar") return revisar();
    if (aviso.conversacion !== codigo) return;
    if (aviso.evento === "venta") void actualizar();
    else if (aviso.evento === "mensaje") {
      agregar(aviso);
      if (!aviso.mio) anotarVisto(aviso.numero);
    } else if (aviso.mio) leidos.current = Math.max(leidos.current, aviso.hasta);
    else anotarVisto(aviso.hasta);
  });

  useEffect(() => {
    const dejarDeEscuchar = escucharChat((aviso) => alLlegar(aviso));
    const cerrar = abrirConversacion(codigo);
    return () => {
      dejarDeEscuchar();
      cerrar();
    };
  }, [codigo]);
  useEffect(() => {
    if (hayDeMas) cambiarPorEnviar(codigo, (lista) => sinLosQueLlegaron(lista, mensajes));
  }, [hayDeMas, codigo, mensajes]);
  useEffect(() => rellenar(), [hueco]);
  useEffect(() => void marcarLeidos(), [ultimo]);

  return {
    conversacion,
    mensajes,
    porEnviar: faltan,
    hayAnteriores: mensajes[0].numero > 1,

    async pedirAnteriores() {
      const supabase = await pedirClienteNavegador();
      agregar(...(await pedirMensajes(supabase, { conversacion: id, yo, antesDe: mensajes[0].numero })));
    },

    /** Con el mismo `id` es otro intento de enviar el mismo mensaje. */
    async enviar(texto: string, idMensaje: string = crypto.randomUUID()) {
      const sinEste = (lista: PorEnviar[]) => lista.filter((otro) => otro.id !== idMensaje);
      cambiarPorEnviar(codigo, (lista) => [...sinEste(lista), { id: idMensaje, texto }]);
      const envio = { destino: id, id: idMensaje, texto };
      const resultado = await enviarMensaje(envio).catch(() => SIN_INTERNET);
      if (resultado.ok) {
        const { numero, enviado } = resultado;
        agregar({ id: idMensaje, numero, mio: true, texto, enviado });
        cambiarPorEnviar(codigo, sinEste);
      } else {
        const fallo = resultado.mensaje;
        cambiarPorEnviar(codigo, (lista) =>
          lista.map((otro) => (otro.id === idMensaje ? { ...otro, fallo } : otro)),
        );
      }
    },

    actualizar,
  };
}
