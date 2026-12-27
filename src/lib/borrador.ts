import type { FotoGuardada } from "./album";
import type { Elegidos } from "./atributos";
import type { Estado } from "./estados";

export type Valores = {
  titulo: string;
  precio: string;
  categoria: string | null;
  /** Solo lo elegido a mano. Lo demás se completa con el título. */
  atributos: Elegidos;
  estado: Estado | null;
  detalle: string;
  descripcion: string;
};

export type Textos = { valores: Valores; categoriaElegida: boolean };
export type Borrador = Textos & { fotos: FotoGuardada[] };

const BASE = "perubaba";
const ALMACEN = "borradores";
const VENCE = 30 * 24 * 60 * 60 * 1000;

// Aparte de los textos: así, escribir una letra no vuelve a guardar todas las fotos.
const claveDeFotos = (usuarioId: string) => `${usuarioId}/fotos`;

/**
 * El borrador vive en el celular, fotos incluidas: así se puede cerrar la app a
 * medias, o quedarse sin internet, y seguir después. Si el navegador no deja
 * guardar (modo privado), publicar funciona igual, solo que sin borrador.
 */
async function usar<T>(modo: IDBTransactionMode, pedir: (almacen: IDBObjectStore) => IDBRequest<T>) {
  const base = await new Promise<IDBDatabase>((listo, fallo) => {
    const pedido = indexedDB.open(BASE, 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(ALMACEN);
    pedido.onsuccess = () => listo(pedido.result);
    pedido.onerror = () => fallo(pedido.error);
  });
  try {
    return await new Promise<T>((listo, fallo) => {
      const transaccion = base.transaction(ALMACEN, modo);
      const pedido = pedir(transaccion.objectStore(ALMACEN));
      transaccion.oncomplete = () => listo(pedido.result);
      transaccion.onabort = transaccion.onerror = () => fallo(transaccion.error);
    });
  } finally {
    base.close();
  }
}

const guardar = (clave: string, datos: unknown) =>
  usar("readwrite", (almacen) => almacen.put({ datos, fecha: Date.now() }, clave)).catch(() => {});

async function leer<T>(clave: string) {
  const guardado = await usar<{ datos: T; fecha: number } | undefined>("readonly", (almacen) =>
    almacen.get(clave),
  ).catch(() => undefined);
  return guardado && Date.now() - guardado.fecha < VENCE ? guardado.datos : undefined;
}

export const guardarTextos = (usuarioId: string, textos: Textos) => guardar(usuarioId, textos);

export const guardarFotos = (usuarioId: string, fotos: FotoGuardada[]) =>
  guardar(claveDeFotos(usuarioId), fotos);

export async function leerBorrador(usuarioId: string) {
  return {
    textos: await leer<Textos>(usuarioId),
    fotos: (await leer<FotoGuardada[]>(claveDeFotos(usuarioId))) ?? [],
  };
}

/** Borra todos: al publicar, al empezar de nuevo y al cerrar sesión. */
export const borrarBorrador = () =>
  usar("readwrite", (almacen) => almacen.clear()).catch(() => {});
