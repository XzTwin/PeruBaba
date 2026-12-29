import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";

import { formatearHace } from "@/lib/formato";
import { rutaPublicacion } from "@/lib/rutas";
import { crearClientePublico, crearClienteServidor } from "@/lib/supabase/servidor";
import { leerFoto } from "@/lib/url-fotos";
import type { SituacionVenta } from "@/lib/ventas";

import { etiquetaPerfil, type Perfil } from "./perfiles";

type Resena = { estrellas: number; texto: string | null };

export type Venta = {
  id: string;
  soyVendedor: boolean;
  titulo: string;
  centimos: number;
  situacion: SituacionVenta;
  /** "hoy", "ayer", "hace 3 días" */
  hace: string;
  persona: { id: string; codigo: string; nombre: string; bloqueada: boolean };
  /** Null si cerraron la conversación. */
  conversacion: string | null;
  /** Null si eliminaron la publicación. La venta sigue. */
  publicacion: { codigo: string; ruta: string; foto: string } | null;
  /** `retirada` si un administrador la quitó. */
  miResena: (Resena & { retirada: boolean }) | null;
  suResena: (Resena & { id: string }) | null;
};

/** Lo que vendió y lo que compró quien mira, desde lo más reciente. */
export const obtenerMisVentas = cache(async (): Promise<Venta[]> => {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.rpc("mis_ventas").throwOnError();
  return data.map((fila) => ({
    id: fila.id,
    soyVendedor: fila.soy_vendedor,
    titulo: fila.titulo,
    centimos: fila.precio_centimos,
    situacion: fila.situacion as SituacionVenta,
    hace: formatearHace(fila.creada_en),
    persona: {
      id: fila.persona_id,
      codigo: fila.persona_codigo,
      nombre: fila.persona_nombre,
      bloqueada: fila.persona_bloqueada,
    },
    conversacion: fila.conversacion,
    publicacion: fila.publicacion_codigo
      ? {
          codigo: fila.publicacion_codigo,
          ruta: rutaPublicacion({ codigo: fila.publicacion_codigo, titulo: fila.titulo }),
          foto: leerFoto(fila.vendedor_id, fila.portada!).mini,
        }
      : null,
    miResena: fila.mis_estrellas
      ? { estrellas: fila.mis_estrellas, texto: fila.mi_texto, retirada: fila.la_retiraron === true }
      : null,
    suResena: fila.su_resena
      ? { id: fila.su_resena, estrellas: fila.sus_estrellas!, texto: fila.su_texto }
      : null,
  }));
});

/** Si le toca a quien mira: confirmar la compra, dejar su reseña o elegir a otra persona. */
export function leToca({ soyVendedor, situacion, miResena }: Venta) {
  if (situacion === "confirmada") return miResena === null;
  return situacion === "por-confirmar" ? !soyVendedor : soyVendedor;
}

export type ResenaPublica = Resena & {
  id: string;
  /** Null si cerró su cuenta. */
  autor: string | null;
  autorVendio: boolean;
  hace: string;
};

/** Las que ve cualquiera en un perfil. Primero las que cuentan algo. */
export async function obtenerResenasDe({ id, codigo }: Pick<Perfil, "id" | "codigo">) {
  "use cache";
  cacheTag(etiquetaPerfil(codigo));
  cacheLife("minutes");

  const { data } = await crearClientePublico()
    .from("resenas")
    .select("id, autor_vendio, estrellas, texto, creada_en, autor:perfiles!resenas_autor_id_fkey(nombre)")
    .eq("sobre_id", id)
    .order("creada_en", { ascending: false })
    .limit(100)
    .throwOnError();
  const todas = data.map(
    (fila): ResenaPublica => ({
      id: fila.id,
      estrellas: fila.estrellas,
      texto: fila.texto,
      autor: fila.autor?.nombre ?? null,
      autorVendio: fila.autor_vendio,
      hace: formatearHace(fila.creada_en),
    }),
  );
  return [...todas.filter(({ texto }) => texto), ...todas.filter(({ texto }) => !texto)];
}
