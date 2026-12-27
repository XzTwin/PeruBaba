import type { SupabaseClient } from "@supabase/supabase-js";

import { frasesDe, nombresDe, type Atributo, type Elegidos } from "./atributos";
import { primeraEn } from "./palabras";
import type { Database } from "./supabase/tipos";

/** Viene de la base: agregar una categoría no necesita cambiar código. */
export type Categoria = {
  id: string;
  nombre: string;
  /** Trazo SVG en un lienzo de 256 × 256. */
  icono: string;
  palabras: string[];
  palabras_decisivas: string[];
  /** Lo que pide además de lo de siempre. La mayoría no pide nada. */
  atributos: Atributo[];
};

const COLUMNAS =
  "id, nombre, icono, palabras, palabras_decisivas, atributos(id, nombre, pregunta, ayuda, falta, varias, libre, en_tarjeta, opciones(id, nombre, frase, palabras, grupos, muestra))" as const;

export async function leerCategorias(cliente: SupabaseClient<Database>): Promise<Categoria[]> {
  const { data } = await cliente
    .from("categorias")
    .select(COLUMNAS)
    .order("orden")
    .order("orden", { referencedTable: "atributos" })
    .order("orden", { referencedTable: "atributos.opciones" })
    .throwOnError();
  return data;
}

/** El dato que dice qué es la cosa: "Casacas y abrigos", "Zapatillas". */
export const atributoTipo = ({ atributos }: Categoria) => atributos.find(({ id }) => id === "tipo");

/**
 * Cómo se llama un grupo de publicaciones: "Zapatillas Nike para hombre talla 42".
 * Donde se eligió más de una cosa no dice ninguna: eso ya se ve en los filtros.
 */
export function describirCategoria(categoria: Categoria, elegidos: Elegidos) {
  const tipo = atributoTipo(categoria);
  const tipos = tipo ? nombresDe(tipo, elegidos) : [];
  const [nombres, frases] = [true, false].map((sinFrase) =>
    categoria.atributos
      .filter((atributo) => atributo !== tipo && elegidos[atributo.id]?.length === 1)
      .filter(({ id, opciones }) => sinFrase === !opciones.find((o) => o.id === elegidos[id][0])?.frase)
      .flatMap((atributo) => frasesDe(atributo, elegidos)),
  );
  return [tipos.length === 1 ? tipos[0] : categoria.nombre, ...nombres, ...frases].join(" ");
}

/**
 * Adivina la categoría por el título, para ahorrar un toque. "Casaca de niña" es
 * ropa, porque empieza por una prenda. "Silla de niña" es de niños aunque empiece por
 * silla. En lo demás manda la primera palabra conocida.
 */
export function sugerirCategoria(titulo: string, categorias: Categoria[]) {
  const primera = (palabrasDe: (categoria: Categoria) => string[]) =>
    primeraEn(titulo, categorias, palabrasDe);

  const tipo = primera((c) => atributoTipo(c)?.opciones.flatMap(({ palabras }) => palabras) ?? []);
  const decisiva = primera((c) => c.palabras_decisivas);
  const comun = primera((c) => c.palabras);
  const vaPrimero = [decisiva, comun].every((otra) => !otra || (tipo && tipo.inicio < otra.inicio));
  return (vaPrimero ? tipo : (decisiva ?? comun))?.cosa.id ?? null;
}
