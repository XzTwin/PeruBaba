// Los datos que pide cada categoría, con los de ropa y moda tal como están en la base.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { completarAtributos, revisarAtributos, type Elegidos } from "@/lib/atributos";
import { leerCategorias, sugerirCategoria, type Categoria } from "@/lib/categorias";

import { crearSupabaseLocal, type SupabaseLocal } from "../../herramientas/supabase-local.mjs";
import {
  crearPerfil,
  entrar,
  idDistrito,
  nombreDeFoto,
  nuevoCliente,
  sinTopes,
  type Cliente,
  type Persona,
} from "./ayudas";

let local: SupabaseLocal;
let visitante: Cliente;
let ana: Persona;
let categorias: Categoria[];
let ropa: Categoria;

const prenda = (titulo: string, atributos: Elegidos, categoria_id = "ropa") => ({
  titulo,
  atributos,
  categoria_id,
  precio_centimos: 5000,
  estado: "buen-estado",
  fotos: [nombreDeFoto()],
});

const publicar = (titulo: string, atributos: Elegidos, categoria?: string) =>
  ana.cliente
    .from("publicaciones")
    .insert(prenda(titulo, atributos, categoria))
    .select("id, codigo, atributos")
    .single();

beforeAll(async () => {
  local = await crearSupabaseLocal({ semillas: false });
  await sinTopes(local);
  visitante = nuevoCliente(local);
  ana = await entrar(local, "ana.prueba@demo.test");
  await crearPerfil(ana.cliente, "Ana Prueba", await idDistrito(local, "Lince")).throwOnError();
  categorias = await leerCategorias(visitante);
  ropa = categorias.find(({ id }) => id === "ropa")!;
});

afterAll(() => local.cerrar());

describe("lo que se completa solo con el título", () => {
  it.each<[string, Elegidos]>([
    ["Casaca de niña talla 8", { genero: ["nina"], tipo: ["casacas"], talla: ["edad-8"] }],
    [
      "Zapatillas Nike de hombre, talla 42",
      { genero: ["hombre"], tipo: ["zapatillas"], talla: ["calzado-42"], marca: ["Nike"] },
    ],
    [
      "Jean Levi's de dama talla 28",
      { genero: ["mujer"], tipo: ["pantalones"], talla: ["num-28"], marca: ["Levi's"] },
    ],
    ["Polo unisex XL", { genero: ["mujer", "hombre"], tipo: ["polos"], talla: ["xl"] }],
    ["Enterizo de bebé 3 a 6 meses", { genero: ["bebe"], tipo: ["vestidos"], talla: ["meses-3-6"] }],
    ["Traje de baño para niño", { genero: ["nino"], tipo: ["bano"] }],
    ["Lentes de sol Ray-Ban", { tipo: ["accesorios"], marca: ["Ray-Ban"] }],
    ["Zapatos de niña talla 30", { genero: ["nina"], tipo: ["zapatos"], talla: ["calzado-30"] }],
    ["Vestido talla única", { tipo: ["vestidos"], talla: ["unica"] }],
    // Una M suelta puede ser cualquier cosa; una talla que no existe, también.
    ["Polera M azul", { tipo: ["poleras"] }],
    ["Polera de mujer talla 99", { genero: ["mujer"], tipo: ["poleras"] }],
  ])("«%s»", (titulo, esperado) => {
    expect(completarAtributos(ropa.atributos, {}, titulo)).toEqual(esperado);
  });
});

describe("a qué categoría va", () => {
  it.each([
    ["Casaca de niña", "ropa"],
    ["Ropa de bebé", "ropa"],
    ["Zapatillas de fútbol", "ropa"],
    ["Chimpunes talla 40", "ropa"],
    ["Traje de baño", "ropa"],
    ["Lentes de sol", "ropa"],
    ["Mochila escolar", "ropa"],
    ["Silla de bebé", "bebes"],
    ["Juguete de niña", "bebes"],
    ["Guantes de boxeo", "deportes"],
    ["Saco de dormir", "deportes"],
    ["Reloj de pared", "hogar"],
    ["Lavadora de ropa", "hogar"],
    ["Estante para zapatos", "muebles"],
    ["Collar para perro", "otros"],
    ["Reloj inteligente", "tecnologia"],
  ])("«%s» → %s", (titulo, categoria) => {
    expect(sugerirCategoria(titulo, categorias)).toBe(categoria);
  });
});

const NO_VALE = /El dato "\w+" de la categoría "\w+" no es válido/;

describe("la base revisa lo mismo que la app", () => {
  const DE_MUJER = { genero: ["mujer"], tipo: ["polos"], talla: ["m"] };

  it("guarda en orden, sin repetidos y sin lo que nadie pidió", async () => {
    const { data } = await publicar("Polo de prueba", {
      ...DE_MUJER,
      genero: ["mujer", "hombre", "mujer"],
      marca: ["Mi marca"],
      color: ["rojo"],
    }).throwOnError();
    expect(data.atributos).toEqual({
      genero: ["hombre", "mujer"],
      tipo: ["polos"],
      talla: ["m"],
      marca: ["Mi marca"],
    });
  });

  it.each<[string, Elegidos]>([
    ["sin ningún dato", {}],
    ["sin decir para quién es", { tipo: ["polos"], talla: ["m"] }],
    ["sin talla", { genero: ["mujer"], tipo: ["polos"] }],
    ["con dos tallas", { ...DE_MUJER, talla: ["m", "l"] }],
    ["con una talla inventada", { ...DE_MUJER, talla: ["gigante"] }],
    ["con una talla de calzado en un polo", { ...DE_MUJER, talla: ["calzado-38"] }],
    ["con talla en una cartera", { ...DE_MUJER, tipo: ["carteras"] }],
    ["con una marca larguísima", { ...DE_MUJER, marca: ["x".repeat(31)] }],
    ["con una marca vacía", { ...DE_MUJER, marca: [" "] }],
  ])("rechaza ropa %s aunque alguien se salte la app", async (_, atributos) => {
    const { error } = await publicar("Polo de prueba", atributos);
    expect(error?.message).toMatch(NO_VALE);
  });

  it("también al editar, y al pasar algo de otra categoría a ropa", async () => {
    const { data: polo } = await publicar("Polo de prueba", DE_MUJER).throwOnError();
    const editar = (id: string, cambios: object) =>
      ana.cliente.from("publicaciones").update(cambios).eq("id", id);
    expect((await editar(polo.id, { atributos: {} })).error?.message).toMatch(NO_VALE);
    expect((await editar(polo.id, { titulo: "Polo editado" })).error).toBeNull();

    const { data: mesa } = await publicar("Mesa de prueba", {}, "muebles").throwOnError();
    expect((await editar(mesa.id, { categoria_id: "ropa" })).error?.message).toMatch(NO_VALE);
    // Y al salir de ropa, sus datos se van.
    await editar(polo.id, { categoria_id: "otros" }).throwOnError();
    const [fila] = await local.sql("select atributos, clave_atributos from publicaciones where id = $1", [
      polo.id,
    ]);
    expect(fila).toEqual({ atributos: {}, clave_atributos: "" });
  });

  it("con 400 combinaciones al azar, la app y la base opinan igual", async () => {
    // Siempre las mismas, para poder repetir una falla.
    let semilla = 7;
    const azar = (hasta: number) => {
      semilla = (semilla * 48271) % 2147483647;
      return semilla % hasta;
    };
    const algunas = <T,>(cosas: T[], cuantas: number) =>
      Array.from({ length: cuantas }, () => cosas[azar(cosas.length)]);
    const combinacion = (): Elegidos =>
      Object.fromEntries(
        ropa.atributos.flatMap(({ id, libre, opciones }) => {
          const ids = opciones.map((o) => o.id);
          const valores = algunas(libre ? [...ids, "Mi marca"] : ids, azar(6) === 0 ? azar(3) : 1);
          return azar(8) === 0 ? [] : [[id, valores]];
        }),
      );

    let aceptadas = 0;
    const distintas: unknown[] = [];
    for (let i = 0; i < 400; i++) {
      const elegidos = combinacion();
      const { valores, errores } = revisarAtributos(ropa.atributos, elegidos);
      const vale = Object.keys(errores).length === 0;
      if (vale) aceptadas++;
      const { data, error } = await publicar("Prenda al azar", valores);
      const enLaBase = error ? null : Object.entries(data.atributos).map(([k, v]) => [k, [...v].sort()]);
      const enLaApp = vale ? Object.entries(valores).map(([k, v]) => [k, [...v].sort()]) : null;
      const comparar = (lista: unknown[][] | null) => JSON.stringify(lista && [...lista].sort());
      if (comparar(enLaBase) !== comparar(enLaApp)) distintas.push({ elegidos, valores, errores, error });
    }
    expect(distintas).toEqual([]);
    // Que el azar no deje un solo lado probado.
    expect(aceptadas).toBeGreaterThan(50);
    expect(aceptadas).toBeLessThan(350);
    await local.sql("delete from publicaciones");
  });
});

describe("buscar ropa", () => {
  const buscar = async (filtros: object) => {
    const { data } = await visitante
      .rpc("buscar_publicaciones", { p_orden: "relevancia", ...filtros })
      .throwOnError();
    return data;
  };
  const titulos = async (texto: string) => (await buscar({ p_texto: texto })).map((p) => p.titulo).sort();

  beforeAll(async () => {
    for (const [titulo, atributos] of [
      ["Casaca de jean", { genero: ["mujer"], tipo: ["casacas"], talla: ["m"], marca: ["levis"] }],
      ["Cortaviento rojo", { genero: ["hombre"], tipo: ["casacas"], talla: ["xl"], marca: ["adidas"] }],
      ["Parka verde", { genero: ["hombre"], tipo: ["casacas"], talla: ["xxl"] }],
      ["Jean azul", { genero: ["hombre"], tipo: ["pantalones"], talla: ["num-38"], marca: ["Mi marca"] }],
      ["Tacos negros", { genero: ["mujer"], tipo: ["zapatos"], talla: ["calzado-38"] }],
      ["Vestido floreado", { genero: ["nina"], tipo: ["vestidos"], talla: ["edad-6"] }],
    ] as [string, Elegidos][]) {
      await publicar(titulo, atributos).throwOnError();
    }
  });

  it.each([
    ["por talla", "talla m", ["Casaca de jean"]],
    ["una XL no es una XXL", "talla xl", ["Cortaviento rojo"]],
    ["por prenda y talla", "casaca talla xxl", ["Parka verde"]],
    ["con otro nombre", "chaqueta", ["Casaca de jean", "Cortaviento rojo", "Parka verde"]],
    ["todo jean es un pantalón", "pantalon 38", ["Jean azul"]],
    ["para quién", "calzado de dama", ["Tacos negros"]],
    ["por marca, como se escriba", "levi's", ["Casaca de jean"]],
    ["por una marca que no está en la lista", "mi marca", ["Jean azul"]],
    ["ropa de niña", "ropa niña", ["Vestido floreado"]],
  ])("%s: «%s»", async (_, texto, esperado) => {
    expect(await titulos(texto)).toEqual(esperado);
  });

  it("los filtros se suman; dentro de cada uno vale cualquiera", async () => {
    const filtrar = async (p_atributos: Elegidos) =>
      (await buscar({ p_categoria: "ropa", p_atributos })).map((p) => p.titulo).sort();
    expect(await filtrar({ tipo: ["casacas"], genero: ["hombre"] })).toEqual([
      "Cortaviento rojo",
      "Parka verde",
    ]);
    expect(await filtrar({ talla: ["m", "xl"] })).toEqual(["Casaca de jean", "Cortaviento rojo"]);
    // Un 38 de pantalón no es un 38 de zapato.
    expect(await filtrar({ talla: ["calzado-38"] })).toEqual(["Tacos negros"]);
    expect(await filtrar({ marca: ["zara"] })).toEqual([]);
    expect(await filtrar({})).toHaveLength(6);
  });

  it("dice qué opciones tienen algo a la venta, sin contar lo pausado ni lo que se escribe", async () => {
    const { data } = await visitante.rpc("opciones_en_venta").throwOnError();
    const de = (atributo: string) =>
      Object.fromEntries(
        data.filter((o) => o.atributo_id === atributo).map((o) => [o.opcion_id, o.total]),
      );
    expect(de("tipo")).toEqual({ casacas: 3, pantalones: 1, vestidos: 1, zapatos: 1 });
    expect(de("marca")).toEqual({ adidas: 1, levis: 1 });
    expect(data[0]).toMatchObject({ opcion_id: "casacas", total: 3 });

    await ana.cliente
      .from("publicaciones")
      .update({ situacion: "pausada" })
      .eq("titulo", "Vestido floreado")
      .throwOnError();
    const despues = await visitante.rpc("opciones_en_venta").throwOnError();
    expect(despues.data.map((o) => o.opcion_id)).not.toContain("vestidos");
  });
});

describe("quién decide qué se pide", () => {
  it("cualquiera lo ve, pero nadie lo cambia desde la app", async () => {
    expect(ropa.atributos.map(({ id }) => id)).toEqual(["genero", "tipo", "talla", "marca"]);
    const cambios = [
      ana.cliente.from("atributos").update({ falta: null }).eq("categoria_id", "ropa"),
      ana.cliente.from("atributos").delete().eq("categoria_id", "ropa"),
      ana.cliente
        .from("opciones")
        .insert({ categoria_id: "ropa", atributo_id: "marca", id: "x", nombre: "X", orden: 99 }),
      ana.cliente.from("opciones").delete().eq("categoria_id", "ropa"),
    ];
    for (const { error } of await Promise.all(cambios)) expect(error?.code).toBe("42501");
  });

  it("nadie escribe a mano con qué se encuentra su publicación", async () => {
    const conTrampa = { ...prenda("Mesa", {}, "muebles"), clave_atributos: "nike adidas" };
    const { error } = await ana.cliente.from("publicaciones").insert(conTrampa as never);
    expect(error?.code).toBe("42501");
  });

  it("un dato nuevo en cualquier categoría funciona sin tocar código", async () => {
    await local.sql(`
      insert into atributos (categoria_id, id, nombre, pregunta, falta, en_tarjeta, orden)
      values ('libros', 'nivel', 'Nivel', '¿De qué nivel es?', 'Elige el nivel.', true, 1)`);
    await local.sql(`
      insert into opciones (categoria_id, atributo_id, id, nombre, palabras, busqueda, orden)
      values ('libros', 'nivel', 'primaria', 'Primaria', '{primaria}', 'primaria escolar', 1),
             ('libros', 'nivel', 'secundaria', 'Secundaria', '{secundaria}', 'secundaria escolar', 2)`);

    const { atributos } = (await leerCategorias(visitante)).find(({ id }) => id === "libros")!;
    const elegidos = completarAtributos(atributos, {}, "Libro de matemática de primaria");
    expect(elegidos).toEqual({ nivel: ["primaria"] });
    expect(revisarAtributos(atributos, {}).errores).toEqual({ nivel: "Elige el nivel." });

    expect((await publicar("Libro sin nivel", {}, "libros")).error?.message).toMatch(NO_VALE);
    await publicar("Libro de matemática", elegidos, "libros").throwOnError();
    const { data } = await visitante
      .rpc("buscar_publicaciones", { p_texto: "escolar", p_atributos: { nivel: ["primaria"] } })
      .throwOnError();
    expect(data).toMatchObject([{ titulo: "Libro de matemática", atributos: elegidos }]);
  });

  it.each([
    ["un nombre que ya usa la dirección", "atributos", "('libros', 'distrito', 'x', 'x', 9)", "id_disponible"],
    ["un nombre con espacios", "atributos", "('libros', 'mi dato', 'x', 'x', 9)", "id_check"],
  ])("un dato no puede tener %s", async (_, tabla, valores, regla) => {
    await expect(
      local.sql(`insert into ${tabla} (categoria_id, id, nombre, pregunta, orden) values ${valores}`),
    ).rejects.toThrow(`atributos_${regla}`);
  });
});
