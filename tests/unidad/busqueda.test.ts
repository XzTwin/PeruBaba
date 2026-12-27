import { describe, expect, it } from "vitest";

import {
  leerFiltros as leer,
  quedanMas,
  rutaBuscar,
  rutaCategoria,
  rutaParecidas,
  SIN_FILTROS,
} from "@/lib/busqueda";
import type { Categoria } from "@/lib/categorias";

const opcion = (id: string, muestra: string[] | null = null, grupos: string[] | null = null) => ({
  id,
  muestra,
  grupos,
});
const CATEGORIAS = [
  { id: "deportes", atributos: [] },
  {
    id: "ropa",
    atributos: [
      { id: "tipo", opciones: [opcion("polos", ["letras"]), opcion("botas", ["calzado"])] },
      { id: "talla", opciones: [opcion("s", null, ["letras"]), opcion("m", null, ["letras"])] },
    ],
  },
] as unknown as Categoria[];

const leerFiltros = (parametros: Parameters<typeof leer>[0]) => leer(parametros, CATEGORIAS);

const deLaRuta = (ruta: string) => {
  const parametros: Record<string, string[]> = {};
  for (const [clave, valor] of new URL(ruta, "http://x").searchParams) {
    (parametros[clave] ??= []).push(valor);
  }
  return leerFiltros(parametros);
};

describe("filtros en la dirección", () => {
  it("sin nada, la dirección queda limpia", () => {
    expect(leerFiltros({})).toEqual(SIN_FILTROS);
    expect(rutaBuscar()).toBe("/buscar");
    expect(rutaBuscar({ texto: "", estados: [] })).toBe("/buscar");
  });

  it("se puede compartir: al leerla sale lo mismo que se eligió", () => {
    const filtros = {
      texto: "bici & casco",
      categoria: "deportes",
      atributos: {},
      estados: ["nuevo", "como-nuevo"] as const,
      distrito: "150116",
      cercanos: true,
      min: 50,
      max: 400,
      orden: "precio-menor" as const,
      hasta: 48,
    };
    const ruta = rutaBuscar({ ...filtros, estados: [...filtros.estados] });
    expect(ruta).toBe(
      "/buscar?q=bici+%26+casco&categoria=deportes&estado=nuevo&estado=como-nuevo&distrito=150116&cercanos=1&min=50&max=400&orden=precio-menor&hasta=48",
    );
    expect(deLaRuta(ruta)).toEqual(filtros);
  });

  it("ignora lo que no se entiende en vez de fallar", () => {
    expect(
      leerFiltros({
        q: "   ",
        categoria: "<script>",
        estado: ["roto", "nuevo"],
        distrito: "Lince",
        cercanos: "1",
        min: "-5",
        max: "barato",
        orden: "__proto__",
        hasta: "999",
      }),
    ).toEqual({ ...SIN_FILTROS, estados: ["nuevo"], hasta: 240 });
  });

  it("lleva los datos de la categoría, y solo si es la suya", () => {
    const filtros = { categoria: "ropa", atributos: { tipo: ["polos"], talla: ["s", "m"] } };
    const ruta = rutaBuscar(filtros);
    expect(ruta).toBe("/buscar?categoria=ropa&tipo=polos&talla=s&talla=m");
    expect(deLaRuta(ruta)).toMatchObject(filtros);

    expect(rutaBuscar({ ...filtros, categoria: undefined })).toBe("/buscar");
    expect(leerFiltros({ categoria: "deportes", talla: "m" })).toMatchObject({ atributos: {} });
    // Una bota no tiene talla M.
    expect(leerFiltros({ categoria: "ropa", tipo: "botas", talla: "m" })).toMatchObject({
      atributos: { tipo: ["botas"] },
    });
  });

  it("ropa y moda empieza en su portada; lo parecido, en su mismo tipo", () => {
    expect(rutaCategoria("ropa")).toBe("/ropa");
    expect(rutaCategoria("deportes")).toBe("/buscar?categoria=deportes");
    const [deportes, ropa] = CATEGORIAS;
    expect(rutaParecidas(ropa, { tipo: ["botas"], talla: ["36"] })).toBe(
      "/buscar?categoria=ropa&tipo=botas",
    );
    expect(rutaParecidas(ropa, {})).toBe("/ropa");
    expect(rutaParecidas(deportes, {})).toBe("/buscar?categoria=deportes");
  });

  it("si el mínimo es mayor que el máximo, los cambia de lugar", () => {
    expect(leerFiltros({ min: "300", max: "50" })).toMatchObject({ min: 50, max: 300 });
  });

  it("«Ver más» aparece solo si queda algo por ver", () => {
    expect(quedanMas(SIN_FILTROS, 24)).toBe(false);
    expect(quedanMas(SIN_FILTROS, 25)).toBe(true);
    expect(quedanMas({ ...SIN_FILTROS, hasta: 240 }, 5000)).toBe(false);
  });
});
