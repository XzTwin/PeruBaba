import { SUPABASE_URL } from "@/lib/entorno";

import { BUCKET_FOTOS, NOMBRE_DE_FOTO, rutasDeFoto } from "./fotos";

const PUBLICAS = `${SUPABASE_URL}/storage/v1/object/public`;

export type Foto = { nombre: string; grande: string; mini: string; ancho: number; alto: number };

export function leerFoto(vendedorId: string, nombre: string): Foto {
  const [, ancho, alto] = NOMBRE_DE_FOTO.exec(nombre) ?? [];
  const { grande, mini } = rutasDeFoto(vendedorId, nombre);
  return {
    nombre,
    grande: `${PUBLICAS}/${BUCKET_FOTOS}/${grande}`,
    mini: `${PUBLICAS}/${BUCKET_FOTOS}/${mini}`,
    ancho: Number(ancho),
    alto: Number(alto),
  };
}

export const urlFotoPerfil = (fotoPath: string | null) =>
  fotoPath && `${PUBLICAS}/avatares/${fotoPath}`;
