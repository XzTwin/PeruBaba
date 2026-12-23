/**
 * El nombre es provisional. Se escribe solo aquí: pantallas, textos legales,
 * vista previa de WhatsApp y app instalada lo toman de este archivo.
 *
 * Fuera del código quedan los correos (`supabase/templates`) y los documentos.
 */
export const MARCA = {
  nombre: "PeruBaba",
  lema: "Lo que ya no usas, alguien lo busca",
  descripcion:
    "Compra y vende cosas usadas en Lima y Callao: fotos, precio y chat, sin vueltas.",
  color: "#c2156b",
} as const;

/** Dirección pública de la web. Sirve para los enlaces y vistas previas. */
export const URL_SITIO = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
