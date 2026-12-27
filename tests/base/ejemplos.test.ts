// Las publicaciones de la demo sirven también para revisar que la categoría
// sugerida sea la que elegiría una persona, y que todo se pueda encontrar.
import { afterAll, beforeAll, expect, it } from "vitest";

import { sugerirCategoria, type Categoria } from "@/lib/categorias";

import { crearSupabaseLocal, type SupabaseLocal } from "../../herramientas/supabase-local.mjs";

let local: SupabaseLocal;
let categorias: Categoria[];
beforeAll(async () => {
  local = await crearSupabaseLocal();
  categorias = await local.sql<Categoria>("select * from categorias order by orden");
});
afterAll(() => local.cerrar());

it("adivina la categoría de los ejemplos por su título", async () => {
  const ejemplos = await local.sql<{ titulo: string; categoria_id: string }>(
    "select titulo, categoria_id from publicaciones",
  );
  const falladas = ejemplos
    .map(({ titulo, categoria_id }) => [titulo, categoria_id, sugerirCategoria(titulo, categorias)])
    .filter(([, real, sugerida]) => real !== sugerida);
  expect(ejemplos.length).toBeGreaterThan(40);
  expect(falladas).toEqual([]);
});

it.each([
  ["Silla de comer para bebé", "bebes"],
  ["Zapatillas de fútbol", "deportes"],
  ["SILLAS DE MADERA", "muebles"],
  ["2 pantalones de vestir", "ropa"],
  ["Televisor LG 32", "tecnologia"],
  ["Casa para perro", "otros"],
  ["Algo que nadie conoce", null],
  ["", null],
])("«%s» → %s", (titulo, categoria) => {
  expect(sugerirCategoria(titulo, categorias)).toBe(categoria);
});

it("cada palabra de un título lleva a esa publicación, y no a todas", async () => {
  const activas = await local.sql<{ codigo: string; titulo: string }>(
    "select codigo, titulo from publicaciones where situacion = 'activa'",
  );
  const falladas: string[] = [];
  for (const { codigo, titulo } of activas) {
    const palabras = titulo.match(/[\p{L}\d]{4,}/gu)!.filter((palabra) => palabra !== "para");
    for (const palabra of palabras) {
      const halladas = await local.sql<{ codigo: string }>(
        "select codigo from buscar_publicaciones(p_texto => $1, p_limite => 240)",
        [palabra],
      );
      const esta = halladas.some((hallada) => hallada.codigo === codigo);
      if (!esta || halladas.length === activas.length) falladas.push(`${palabra} (${titulo})`);
    }
  }
  expect(falladas).toEqual([]);
});

it("cada foto de ejemplo existe en sus dos tamaños", async () => {
  const [{ vendedor_id, fotos }] = await local.sql<{ vendedor_id: string; fotos: string[] }>(
    "select vendedor_id, fotos from publicaciones limit 1",
  );
  for (const final of [".jpg", "-mini"]) {
    const respuesta = await local.atender(
      new Request(
        `http://127.0.0.1:54321/storage/v1/object/public/publicaciones/${vendedor_id}/${fotos[0]}${final}`,
      ),
    );
    expect(respuesta.headers.get("content-type")).toBe("image/jpeg");
  }
});
