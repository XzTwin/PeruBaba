import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";

import { datosDeTarjeta, type Elegidos } from "@/lib/atributos";
import type { Filtros } from "@/lib/busqueda";
import type { Categoria } from "@/lib/categorias";
import { SUPABASE_URL } from "@/lib/entorno";
import type { Estado, Situacion } from "@/lib/estados";
import { formatearHace } from "@/lib/formato";
import { BUCKET_FOTOS, NOMBRE_DE_FOTO, rutasDeFoto } from "@/lib/fotos";
import { obtenerSesion } from "@/lib/sesion";
import { crearClientePublico, crearClienteServidor } from "@/lib/supabase/servidor";

import { obtenerCategorias } from "./categorias";
import { COLUMNAS_PERFIL, etiquetaPerfil, type Perfil } from "./perfiles";

/** Todas las listas. Se renuevan cuando alguien publica, edita o vende algo. */
export const ETIQUETA_PUBLICACIONES = "publicaciones";
export const etiquetaPublicacion = (codigo: string) => `publicacion:${codigo}`;

export type Foto = { nombre: string; grande: string; mini: string; ancho: number; alto: number };

/** Lo justo para una tarjeta. */
export type Resumen = {
  codigo: string;
  titulo: string;
  centimos: number;
  /** Lo que su categoría muestra en las listas: ["Talla M"]. */
  datos: string[];
  estado: Estado;
  situacion: Situacion;
  distrito: string;
  portada: string;
};

export type Publicacion = {
  id: string;
  codigo: string;
  titulo: string;
  descripcion: string | null;
  centimos: number;
  estado: Estado;
  detalle: string | null;
  situacion: Situacion;
  /** "hoy", "ayer", "hace 3 días" */
  hace: string;
  fotos: Foto[];
  categoria: { id: string; nombre: string };
  atributos: Elegidos;
  vendedor: Perfil;
};

function leerFoto(vendedorId: string, nombre: string): Foto {
  const [, ancho, alto] = NOMBRE_DE_FOTO.exec(nombre) ?? [];
  const { grande, mini } = rutasDeFoto(vendedorId, nombre);
  const base = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_FOTOS}`;
  return {
    nombre,
    grande: `${base}/${grande}`,
    mini: `${base}/${mini}`,
    ancho: Number(ancho),
    alto: Number(alto),
  };
}

type FilaResumen = {
  codigo: string;
  titulo: string;
  precio_centimos: number;
  categoria_id: string;
  atributos: Elegidos;
  estado: string;
  situacion: string;
  fotos: string[];
  vendedor_id: string;
};

const resumir = (fila: FilaResumen, distrito: string, categorias: Categoria[]): Resumen => ({
  codigo: fila.codigo,
  titulo: fila.titulo,
  centimos: fila.precio_centimos,
  datos: datosDeTarjeta(
    categorias.find(({ id }) => id === fila.categoria_id)?.atributos ?? [],
    fila.atributos,
  ),
  estado: fila.estado as Estado,
  situacion: fila.situacion as Situacion,
  distrito,
  portada: leerFoto(fila.vendedor_id, fila.fotos[0]).mini,
});

// Hay dos caminos de una publicación a un perfil: quien vende y quienes la guardaron.
const VENDEDOR = "perfiles!publicaciones_vendedor_id_fkey" as const;
const COLUMNAS_RESUMEN =
  `codigo, titulo, precio_centimos, categoria_id, atributos, estado, situacion, fotos, vendedor_id, vendedor:${VENDEDOR}(distrito:distritos(nombre))` as const;
const COLUMNAS_PUBLICACION =
  `id, codigo, titulo, descripcion, precio_centimos, estado, detalle, situacion, publicada_en, fotos, categoria:categorias(id, nombre), atributos, vendedor:${VENDEDOR}(${COLUMNAS_PERFIL})` as const;

export type Resultados = {
  lista: Resumen[];
  total: number;
  /** Nada tiene todas las palabras: es lo más parecido. */
  parcial: boolean;
};

export async function buscarPublicaciones(filtros: Filtros): Promise<Resultados> {
  "use cache";
  cacheTag(ETIQUETA_PUBLICACIONES);
  cacheLife("minutes");

  const { texto, categoria, atributos, estados, distrito, cercanos, min, max, orden, hasta } =
    filtros;
  const categorias = await obtenerCategorias();
  const { data } = await crearClientePublico()
    .rpc("buscar_publicaciones", {
      p_texto: texto,
      p_categoria: categoria,
      p_atributos: atributos,
      p_estados: estados.length ? estados : undefined,
      p_distrito: cercanos ? undefined : distrito,
      p_cerca_de: cercanos ? distrito : undefined,
      p_precio_min: min && min * 100,
      p_precio_max: max && max * 100,
      p_orden: orden ?? (texto ? "relevancia" : cercanos ? "cerca" : "recientes"),
      p_limite: hasta,
    })
    .throwOnError();
  return {
    lista: data.map((fila) => resumir(fila, fila.distrito, categorias)),
    total: data[0]?.total ?? 0,
    parcial: data[0]?.parcial ?? false,
  };
}

/** Qué opciones de cada categoría tienen algo a la venta: { ropa: { talla: ["m", "s"] } } */
export async function obtenerOpcionesEnVenta(): Promise<Record<string, Elegidos>> {
  "use cache";
  cacheTag(ETIQUETA_PUBLICACIONES);
  cacheLife("minutes");

  const { data } = await crearClientePublico().rpc("opciones_en_venta").throwOnError();
  const enVenta: Record<string, Elegidos> = {};
  for (const { categoria_id, atributo_id, opcion_id } of data) {
    ((enVenta[categoria_id] ??= {})[atributo_id] ??= []).push(opcion_id);
  }
  return enVenta;
}

/** Lo que ve cualquiera en el perfil de alguien: primero lo que sigue a la venta. */
export async function obtenerPublicacionesDe(vendedorId: string): Promise<Resumen[]> {
  "use cache";
  cacheTag(ETIQUETA_PUBLICACIONES);
  cacheLife("minutes");

  const categorias = await obtenerCategorias();
  const { data } = await crearClientePublico()
    .from("publicaciones")
    .select(COLUMNAS_RESUMEN)
    .eq("vendedor_id", vendedorId)
    .order("situacion")
    .order("publicada_en", { ascending: false })
    .limit(100)
    .throwOnError();
  return data.map((fila) => resumir(fila, fila.vendedor.distrito.nombre, categorias));
}

type Cliente = ReturnType<typeof crearClientePublico>;

async function leerPublicacion(cliente: Cliente, codigo: string): Promise<Publicacion | null> {
  const { data: fila } = await cliente
    .from("publicaciones")
    .select(COLUMNAS_PUBLICACION)
    .eq("codigo", codigo)
    .maybeSingle()
    .throwOnError();
  if (!fila) return null;

  const { precio_centimos, publicada_en, estado, situacion, fotos, ...resto } = fila;
  return {
    ...resto,
    centimos: precio_centimos,
    estado: estado as Estado,
    situacion: situacion as Situacion,
    hace: formatearHace(publicada_en),
    fotos: fotos.map((nombre) => leerFoto(fila.vendedor.id, nombre)),
  };
}

/** La que ve cualquiera. Null si no existe o está en pausa. */
export async function obtenerPublicacion(codigo: string): Promise<Publicacion | null> {
  "use cache";
  cacheTag(etiquetaPublicacion(codigo));
  cacheLife("minutes");

  const publicacion = await leerPublicacion(crearClientePublico(), codigo);
  // También cambia si quien vende edita su nombre, su foto o su distrito.
  if (publicacion) cacheTag(etiquetaPerfil(publicacion.vendedor.codigo));
  return publicacion;
}

/** La propia, aunque esté en pausa. Null si es de otra persona. */
export const obtenerMiPublicacion = cache(async (codigo: string): Promise<Publicacion | null> => {
  const sesion = await obtenerSesion();
  if (!sesion) return null;
  const publicacion = await leerPublicacion(await crearClienteServidor(), codigo);
  return publicacion?.vendedor.id === sesion.id ? publicacion : null;
});

/** Las propias: a la venta, en pausa y vendidas. */
export async function obtenerMisPublicaciones(usuarioId: string): Promise<Resumen[]> {
  const categorias = await obtenerCategorias();
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("publicaciones")
    .select(COLUMNAS_RESUMEN)
    .eq("vendedor_id", usuarioId)
    .order("situacion")
    .order("publicada_en", { ascending: false })
    .limit(200)
    .throwOnError();
  return data.map((fila) => resumir(fila, fila.vendedor.distrito.nombre, categorias));
}

/** Las guardadas, desde la más reciente. Las que ya no están a la vista no salen. */
export async function obtenerFavoritos(): Promise<Resumen[]> {
  const categorias = await obtenerCategorias();
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("favoritos")
    .select(`publicacion:publicaciones(${COLUMNAS_RESUMEN})`)
    .order("creado_en", { ascending: false })
    .limit(200)
    .throwOnError();
  return data
    .map(({ publicacion }) => publicacion)
    .filter((fila) => fila !== null)
    .map((fila) => resumir(fila, fila.vendedor.distrito.nombre, categorias));
}

export async function esFavorita(publicacionId: string) {
  if (!(await obtenerSesion())) return false;
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("favoritos")
    .select("publicacion_id")
    .eq("publicacion_id", publicacionId)
    .maybeSingle()
    .throwOnError();
  return data !== null;
}
