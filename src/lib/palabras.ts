/** "¡Casaca LEVI'S, talla M!" → ["casaca", "levis", "talla", "m"] */
export const enPalabras = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

// Sin saber cuál es el singular: "aretes" es arete y "pantalones", pantalón.
const formas = (palabra: string) => [palabra, palabra.replace(/s$/, ""), palabra.replace(/es$/, "")];

/**
 * La primera de estas cosas que nombra un texto, y dónde empieza. Si dos empiezan
 * en el mismo lugar gana la frase más larga: "traje de baño" antes que "traje".
 */
export function primeraEn<T>(texto: string, cosas: T[], frasesDe: (cosa: T) => string[]) {
  const palabras = enPalabras(texto).map(formas);
  let mejor: { cosa: T; inicio: number; largo: number } | undefined;
  for (const cosa of cosas) {
    for (const frase of frasesDe(cosa)) {
      const partes = frase.split(" ");
      const inicio = palabras.findIndex((_, i) =>
        partes.every((parte, j) => palabras[i + j]?.includes(parte)),
      );
      const gana =
        !mejor ||
        inicio < mejor.inicio ||
        (inicio === mejor.inicio && partes.length > mejor.largo);
      if (inicio >= 0 && gana) mejor = { cosa, inicio, largo: partes.length };
    }
  }
  return mejor;
}
