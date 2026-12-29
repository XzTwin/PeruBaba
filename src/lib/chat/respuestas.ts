import type { Situacion } from "@/lib/estados";

export const PREGUNTAS = [
  "¿Sigue disponible?",
  "¿Cuál es el precio final?",
  "¿Dónde hacemos la entrega?",
];
export const YA_SE_VENDIO = "Ya se vendió";
const RESPUESTAS = ["Sí, sigue disponible", YA_SE_VENDIO];

/**
 * Lo que se puede mandar con un toque en este momento, sin repetir lo que ya dijo. Quien
 * vende las ve solo cuando le toca contestar.
 */
export function respuestasRapidas({
  soyVendedor,
  situacion,
  mensajes,
}: {
  soyVendedor: boolean;
  /** Null si eliminaron la publicación. */
  situacion: Situacion | null;
  mensajes: { mio: boolean; texto: string }[];
}): string[] {
  if (soyVendedor && mensajes.at(-1)?.mio !== false) return [];
  const seAcabo = situacion !== "activa" && situacion !== "pausada";
  const todas = soyVendedor ? RESPUESTAS : PREGUNTAS;
  return todas.filter(
    (frase) =>
      !mensajes.some(({ mio, texto }) => mio && texto === frase) &&
      (!seAcabo || frase === YA_SE_VENDIO),
  );
}
