/** Viene de la base: agregar una categoría no necesita cambiar código. */
export type Categoria = {
  id: string;
  nombre: string;
  /** Trazo SVG en un lienzo de 256 × 256. */
  icono: string;
  palabras: string[];
  palabras_decisivas: string[];
};

function enSingular(palabra: string) {
  if (palabra.length >= 5 && /[^aeiou]es$/.test(palabra)) return palabra.slice(0, -2);
  return palabra.length > 3 ? palabra.replace(/s$/, "") : palabra;
}

/**
 * Adivina la categoría por el título, para ahorrar un toque. "Silla de bebé" es de
 * bebés aunque empiece por silla; en lo demás manda la primera palabra conocida.
 */
export function sugerirCategoria(titulo: string, categorias: Categoria[]) {
  const palabras = titulo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .flatMap((palabra) => [palabra, enSingular(palabra)]);

  for (const lista of ["palabras_decisivas", "palabras"] as const) {
    for (const palabra of palabras) {
      const hallada = categorias.find((categoria) => categoria[lista].includes(palabra));
      if (hallada) return hallada.id;
    }
  }
  return null;
}
