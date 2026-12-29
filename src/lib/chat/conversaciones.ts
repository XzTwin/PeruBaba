import type { SupabaseClient } from "@supabase/supabase-js";

import type { Situacion } from "@/lib/estados";
import { rutaPublicacion } from "@/lib/rutas";
import type { Database } from "@/lib/supabase/tipos";
import { leerFoto, urlFotoPerfil } from "@/lib/url-fotos";
import type { SituacionVenta } from "@/lib/ventas";

import type { Mensaje } from "./mensajes";

/** Sirve igual con el cliente del servidor y con el del navegador: la base aplica los permisos. */
type Cliente = SupabaseClient<Database>;

export type Conversacion = {
  id: string;
  codigo: string;
  soyVendedor: boolean;
  persona: {
    id: string;
    codigo: string;
    nombre: string;
    foto: string | null;
    verificada: boolean;
    respuestaMinutos: number | null;
    suspendida: boolean;
    /** La bloqueó quien mira. Si fue al revés, no se le dice. */
    bloqueada: boolean;
  };
  titulo: string;
  /** Null si eliminaron la publicación. */
  producto: {
    codigo: string;
    ruta: string;
    centimos: number;
    situacion: Situacion;
    foto: string;
  } | null;
  /** Null si nadie marcó una venta entre los dos. */
  venta: { id: string; situacion: SituacionVenta; resenada: boolean } | null;
  mensajes: number;
  sinLeer: number;
  /** Hasta qué número leyó la otra persona. */
  leidosPorLaOtra: number;
  ultimo: { texto: string; mio: boolean; enviado: string };
};

type Fila = Database["public"]["Functions"]["mis_conversaciones"]["Returns"][number];

const leerConversacion = (fila: Fila): Conversacion => ({
  id: fila.id,
  codigo: fila.codigo,
  soyVendedor: fila.soy_vendedor,
  persona: {
    id: fila.persona_id,
    codigo: fila.persona_codigo,
    nombre: fila.persona_nombre,
    foto: urlFotoPerfil(fila.persona_foto),
    verificada: fila.persona_verificada,
    respuestaMinutos: fila.persona_respuesta,
    suspendida: fila.persona_suspendida,
    bloqueada: fila.persona_bloqueada,
  },
  titulo: fila.titulo,
  producto: fila.publicacion_codigo
    ? {
        codigo: fila.publicacion_codigo,
        ruta: rutaPublicacion({ codigo: fila.publicacion_codigo, titulo: fila.titulo }),
        centimos: fila.precio_centimos!,
        situacion: fila.situacion as Situacion,
        foto: leerFoto(fila.vendedor_id, fila.portada!).mini,
      }
    : null,
  venta: fila.venta_id
    ? {
        id: fila.venta_id,
        situacion: fila.venta_situacion as SituacionVenta,
        resenada: fila.venta_resenada,
      }
    : null,
  mensajes: fila.mensajes,
  sinLeer: fila.sin_leer,
  leidosPorLaOtra: fila.leidos_por_la_otra,
  ultimo: { texto: fila.ultimo_texto, mio: fila.ultimo_mio, enviado: fila.ultimo_en },
});

/** Las propias, desde la que tuvo el último mensaje. */
export async function pedirConversaciones(cliente: Cliente, codigo?: string) {
  const { data } = await cliente
    .rpc("mis_conversaciones", codigo ? { p_codigo: codigo } : {})
    .throwOnError();
  return data.map(leerConversacion);
}

const MENSAJES_POR_VEZ = 30;

/**
 * Un grupo de mensajes de una conversación, en orden: los últimos, los que siguen a un
 * número (`desde`) o los que están justo antes (`antesDe`).
 */
export async function pedirMensajes(
  cliente: Cliente,
  { conversacion, yo, desde, antesDe }: {
    conversacion: string;
    yo: string;
    desde?: number;
    antesDe?: number;
  },
): Promise<Mensaje[]> {
  let pedido = cliente
    .from("mensajes")
    .select("id, numero, autor_id, texto, enviado_en")
    .eq("conversacion_id", conversacion);
  if (desde !== undefined) pedido = pedido.gt("numero", desde);
  if (antesDe !== undefined) pedido = pedido.lt("numero", antesDe);
  const { data } = await pedido
    .order("numero", { ascending: desde !== undefined })
    .limit(MENSAJES_POR_VEZ)
    .throwOnError();
  return data
    .map(({ id, numero, autor_id, texto, enviado_en }) => ({
      id, numero, mio: autor_id === yo, texto, enviado: enviado_en,
    }))
    .sort((a, b) => a.numero - b.numero);
}
