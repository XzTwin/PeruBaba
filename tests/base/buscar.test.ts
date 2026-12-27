// La búsqueda completa, contra un Postgres en memoria.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { crearSupabaseLocal, type SupabaseLocal } from "../../herramientas/supabase-local.mjs";
import { crearPerfil, entrar, idDistrito, nombreDeFoto, nuevoCliente, type Cliente } from "./ayudas";

let local: SupabaseLocal;
let visitante: Cliente;
let lince: string;
let ancon: string;

const CASACA = { genero: ["mujer"], tipo: ["casacas"], talla: ["m"] };

type Filtros = NonNullable<Parameters<Cliente["rpc"]>[1]>;

async function buscar(filtros: Filtros = {}) {
  const { data } = await visitante
    .rpc("buscar_publicaciones", { p_orden: "relevancia", ...filtros })
    .throwOnError();
  return data;
}
const titulos = async (filtros?: Filtros) => (await buscar(filtros)).map((p) => p.titulo);

beforeAll(async () => {
  local = await crearSupabaseLocal({ semillas: false });
  visitante = nuevoCliente(local);
  lince = await idDistrito(local, "Lince");
  ancon = await idDistrito(local, "Ancón");

  const publicar = async (
    correo: string,
    distrito: string,
    cosas: [titulo: string, soles: number, categoria: string, estado: string, descripcion?: string][],
  ) => {
    const { cliente } = await entrar(local, correo);
    await crearPerfil(cliente, "Persona Prueba", await idDistrito(local, distrito)).throwOnError();
    for (const [titulo, soles, categoria_id, estado, descripcion] of cosas) {
      await cliente
        .from("publicaciones")
        .insert({
          titulo,
          precio_centimos: soles * 100,
          categoria_id,
          estado,
          descripcion,
          atributos: categoria_id === "ropa" ? CASACA : {},
          detalle: estado === "con-detalles" ? "Tiene una raya" : undefined,
          fotos: [nombreDeFoto()],
        })
        .throwOnError();
    }
  };
  await publicar("uno@demo.test", "Lince", [
    ["Lámpara de mesa", 65, "hogar", "como-nuevo"],
    ["Bicicleta aro 26", 420, "deportes", "buen-estado"],
    ["Sillón de un cuerpo", 280, "muebles", "con-detalles"],
    ["Colchón de dos plazas", 900, "muebles", "buen-estado"],
  ]);
  await publicar("dos@demo.test", "San Isidro", [
    ["Silla de comedor", 60, "muebles", "nuevo", "Combina con una lámpara clásica"],
    ["Cocina a gas de 4 hornillas", 350, "hogar", "buen-estado"],
    ["iPhone 11 de 64 GB", 780, "tecnologia", "con-detalles"],
  ]);
  await publicar("tres@demo.test", "Ventanilla", [
    ["iPhone 13", 1500, "tecnologia", "como-nuevo"],
    ["Casaca de jean M", 70, "ropa", "buen-estado"],
  ]);
});

afterAll(() => local.cerrar());

describe("entiende lo que la gente escribe", () => {
  it.each([
    ["sin tilde", "sillon", "Sillón de un cuerpo"],
    ["en plural", "bicicletas", "Bicicleta aro 26"],
    ["plural con -es", "sillones", "Sillón de un cuerpo"],
    ["a medias", "bici", "Bicicleta aro 26"],
    ["en mayúsculas", "CASACA", "Casaca de jean M"],
    ["b por v", "vicicleta", "Bicicleta aro 26"],
    ["s por c", "cosina", "Cocina a gas de 4 hornillas"],
    ["n por m", "lanpara", "Lámpara de mesa"],
    ["sin h", "ornillas", "Cocina a gas de 4 hornillas"],
    ["una letra de menos", "bicileta", "Bicicleta aro 26"],
    ["con ch", "colchon", "Colchón de dos plazas"],
    ["con ch, en plural", "colchones", "Colchón de dos plazas"],
    ["una frase", "busco una casaca barata", "Casaca de jean M"],
    ["con signos", "¿¡lámpara!?", "Lámpara de mesa"],
    ["por el nombre de la categoría", "ropa", "Casaca de jean M"],
  ])("%s: «%s»", async (_, texto, esperado) => {
    expect((await titulos({ p_texto: texto }))[0]).toBe(esperado);
  });

  it("los números deben coincidir", async () => {
    expect(await titulos({ p_texto: "iphone 11" })).toEqual(["iPhone 11 de 64 GB"]);
  });

  it("no confunde palabras cortas que se parecen", async () => {
    expect(await titulos({ p_texto: "silla" })).toEqual(["Silla de comedor"]);
    expect(await titulos({ p_texto: "sillón" })).toEqual(["Sillón de un cuerpo"]);
  });

  it("pone primero lo que coincide en el título", async () => {
    expect(await titulos({ p_texto: "lampara" })).toEqual(["Lámpara de mesa", "Silla de comedor"]);
  });

  it("si nada tiene todas las palabras, muestra lo más parecido y lo dice", async () => {
    const hallado = await buscar({ p_texto: "casaca jean azul" });
    expect(hallado).toMatchObject([{ titulo: "Casaca de jean M", parcial: true }]);
    expect(await buscar({ p_texto: "casaca jean" })).toMatchObject([{ parcial: false }]);
  });

  it("de un texto larguísimo lee solo el principio", async () => {
    const pesado = `lampara ${"zapallo ".repeat(20_000)}`;
    expect((await titulos({ p_texto: pesado }))[0]).toBe("Lámpara de mesa");
  });

  it("si no hay nada parecido, no inventa", async () => {
    expect(await buscar({ p_texto: "xilofono" })).toEqual([]);
  });

  it.each(["%", "_", "'", "\\", "'; drop table publicaciones; --", "a".repeat(500)])(
    "no se rompe con «%s»",
    async (texto) => {
      await expect(buscar({ p_texto: texto })).resolves.toBeInstanceOf(Array);
    },
  );
});

describe("filtros y orden", () => {
  it("sin nada, muestra todo", async () => {
    const todo = await buscar();
    expect(todo).toHaveLength(9);
    expect(todo[0].total).toBe(9);
  });

  it("filtra por categoría, estado, distrito y precio a la vez", async () => {
    expect(await titulos({ p_categoria: "hogar" })).toHaveLength(2);
    expect(await titulos({ p_estados: ["nuevo", "como-nuevo"] })).toHaveLength(3);
    expect(await titulos({ p_distrito: lince })).toHaveLength(4);
    expect(await titulos({ p_precio_min: 7000, p_precio_max: 28000 })).toHaveLength(2);
    expect(
      await titulos({ p_categoria: "hogar", p_distrito: lince, p_precio_max: 10000 }),
    ).toEqual(["Lámpara de mesa"]);
  });

  it("ordena por precio", async () => {
    const precios = async (p_orden: string) =>
      (await buscar({ p_orden })).map((p) => p.precio_centimos / 100);
    expect(await precios("precio-menor")).toEqual([60, 65, 70, 280, 350, 420, 780, 900, 1500]);
    expect(await precios("precio-mayor")).toEqual([1500, 900, 780, 420, 350, 280, 70, 65, 60]);
  });

  it("«cerca» empieza por su distrito y deja fuera lo que queda lejos", async () => {
    const cerca = await buscar({ p_cerca_de: lince, p_orden: "cerca" });
    expect(cerca.map((p) => p.distrito)).toEqual([
      "Lince", "Lince", "Lince", "Lince", "San Isidro", "San Isidro", "San Isidro",
    ]);
    expect(await buscar({ p_cerca_de: ancon, p_orden: "cerca" })).toEqual([]);
  });

  it("dice cuántas hay en total aunque muestre menos, y no acepta límites absurdos", async () => {
    const dos = await buscar({ p_limite: 2 });
    expect(dos).toHaveLength(2);
    expect(dos[0].total).toBe(9);
    expect(await buscar({ p_limite: -5 })).toHaveLength(1);
    expect(await buscar({ p_limite: 1_000_000 })).toHaveLength(9);
  });
});
