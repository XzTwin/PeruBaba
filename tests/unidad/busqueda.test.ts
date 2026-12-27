import { describe, expect, it } from "vitest";

import { leerFiltros, quedanMas, rutaBuscar, SIN_FILTROS } from "@/lib/busqueda";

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

  it("si el mínimo es mayor que el máximo, los cambia de lugar", () => {
    expect(leerFiltros({ min: "300", max: "50" })).toMatchObject({ min: 50, max: 300 });
  });

  it("«Ver más» aparece solo si queda algo por ver", () => {
    expect(quedanMas(SIN_FILTROS, 24)).toBe(false);
    expect(quedanMas(SIN_FILTROS, 25)).toBe(true);
    expect(quedanMas({ ...SIN_FILTROS, hasta: 240 }, 5000)).toBe(false);
  });
});
