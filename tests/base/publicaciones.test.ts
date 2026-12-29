// Quién puede publicar, cambiar y ver qué. Corre las migraciones reales sobre un
// Postgres en memoria y usa el mismo cliente que la app.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { crearSupabaseLocal, type SupabaseLocal } from "../../herramientas/supabase-local.mjs";
import {
  crearPerfil,
  entrar,
  foto,
  idDistrito,
  nombreDeFoto,
  nuevoCliente,
  type Cliente,
  type Persona,
} from "./ayudas";

let local: SupabaseLocal;
let visitante: Cliente;
let ana: Persona;
let beto: Persona;

const datos = (cambios = {}) => ({
  titulo: "Lámpara de mesa",
  precio_centimos: 6500,
  categoria_id: "hogar",
  estado: "buen-estado",
  fotos: [nombreDeFoto()],
  ...cambios,
});

async function publicar({ cliente }: Persona, cambios = {}) {
  const { data } = await cliente
    .from("publicaciones")
    .insert(datos(cambios))
    .select("id, codigo")
    .single()
    .throwOnError();
  return data;
}

/** Cómo queda en la base, sin pasar por los permisos. */
const enLaBase = async (id: string) =>
  (await local.sql<Record<string, unknown>>("select * from publicaciones where id = $1", [id]))[0];

beforeAll(async () => {
  local = await crearSupabaseLocal({ semillas: false });
  visitante = nuevoCliente(local);
  ana = await entrar(local, "ana.prueba@demo.test");
  beto = await entrar(local, "beto.prueba@demo.test");
  const lince = await idDistrito(local, "Lince");
  await crearPerfil(ana.cliente, "Ana Prueba", lince).throwOnError();
  await crearPerfil(beto.cliente, "Beto Prueba", lince).throwOnError();
});

afterAll(() => local.cerrar());

describe("publicar", () => {
  it("sale a nombre de quien publica, activa y con un código para el enlace", async () => {
    const { id, codigo } = await publicar(ana);
    expect(codigo).toMatch(/^[2-9a-z]{8}$/);
    expect(await enLaBase(id)).toMatchObject({
      vendedor_id: ana.id,
      situacion: "activa",
      moneda: "PEN",
      vendida_en: null,
    });
  });

  it("la primera vez activa las ventas en el perfil y conserva la fecha", async () => {
    const perfil = () => visitante.from("perfiles").select("vende_desde").eq("id", beto.id).single();
    expect((await perfil()).data?.vende_desde).toBeNull();
    await publicar(beto);
    const { data: primera } = await perfil();
    expect(primera?.vende_desde).toBeTruthy();
    await publicar(beto);
    expect((await perfil()).data).toEqual(primera);
  });

  it("no se puede sin cuenta", async () => {
    const { error } = await visitante.from("publicaciones").insert(datos());
    expect(error?.code).toBe("42501");
  });

  it.each([
    ["a nombre de otra persona", () => ({ vendedor_id: beto.id })],
    ["con el código que quiera", () => ({ codigo: "aaaaaaaa" })],
    ["con otra fecha, para salir primero", () => ({ publicada_en: "2030-01-01" })],
    ["en otra moneda", () => ({ moneda: "USD" })],
  ])("no se puede %s", async (_, cambios) => {
    const { error } = await ana.cliente.from("publicaciones").insert(datos(cambios()));
    expect(error?.code).toBe("42501");
  });

  it.each([
    ["sin fotos", "fotos_validas", { fotos: [] }],
    ["con nueve fotos", "fotos_validas", { fotos: Array.from({ length: 9 }, nombreDeFoto) }],
    ["con una foto de otra carpeta", "fotos_validas", { fotos: ["../otra-persona/foto"] }],
    ["con un hueco entre las fotos", "fotos_validas", { fotos: [nombreDeFoto(), null] }],
    ["con listas dentro de la lista", "fotos_validas", { fotos: [[nombreDeFoto()], [nombreDeFoto()]] }],
    ["con un título muy corto", "titulo_valido", { titulo: "TV" }],
    ["con un título muy largo", "titulo_valido", { titulo: "x".repeat(71) }],
    ["gratis", "precio_valido", { precio_centimos: 0 }],
    ["con un precio imposible", "precio_valido", { precio_centimos: 100_000_000 }],
    ["con un estado inventado", "estado_valido", { estado: "regular" }],
    ["con detalles sin contarlos", "detalle_contado", { estado: "con-detalles" }],
    ["con un detalle vacío", "detalle_contado", { estado: "con-detalles", detalle: "       " }],
    ["en una categoría que no existe", "categoria_id_fkey", { categoria_id: "inventada" }],
  ])("la base rechaza publicar %s aunque alguien se salte la app", async (_, regla, cambios) => {
    const { error } = await ana.cliente.from("publicaciones").insert(datos(cambios));
    expect(error?.message).toContain(`publicaciones_${regla}`);
  });
});

it("si se toca «Publicar» dos veces con internet malo, no sale repetida", async () => {
  const fotos = [nombreDeFoto()];
  await publicar(ana, { fotos });
  const otraVez = await ana.cliente.from("publicaciones").insert(datos({ fotos }));
  expect(otraVez.error?.code).toBe("23505");
  // Copiar el nombre de una foto ajena no le impide a nadie usar la suya.
  await publicar(beto, { fotos });
});

describe("lo que ve cada quien", () => {
  it("una pausada solo la ve su dueña", async () => {
    const { id } = await publicar(ana, { titulo: "Pausada de prueba" });
    await ana.cliente.from("publicaciones").update({ situacion: "pausada" }).eq("id", id).throwOnError();

    const ver = async (cliente: Cliente) =>
      (await cliente.from("publicaciones").select("titulo").eq("id", id)).data;
    expect(await ver(visitante)).toEqual([]);
    expect(await ver(beto.cliente)).toEqual([]);
    expect(await ver(ana.cliente)).toEqual([{ titulo: "Pausada de prueba" }]);
  });

  it("una vendida se sigue viendo, con su fecha, pero no sale al buscar", async () => {
    const { id, codigo } = await publicar(ana, { titulo: "Vendida de prueba" });
    await ana.cliente.from("publicaciones").update({ situacion: "vendida" }).eq("id", id).throwOnError();

    const { data } = await visitante.from("publicaciones").select("codigo, vendida_en").eq("id", id);
    expect(data).toEqual([{ codigo, vendida_en: expect.any(String) }]);
    const { data: halladas } = await visitante.rpc("buscar_publicaciones", { p_texto: "vendida prueba" });
    expect(halladas?.map((p) => p.codigo)).not.toContain(codigo);

    await ana.cliente.from("publicaciones").update({ situacion: "activa" }).eq("id", id).throwOnError();
    expect(await enLaBase(id)).toMatchObject({ situacion: "activa", vendida_en: null });
  });
});

describe("cambiar una publicación", () => {
  it("su dueña cambia lo que publicó", async () => {
    const { id } = await publicar(ana);
    await ana.cliente
      .from("publicaciones")
      .update({ titulo: "Lámpara azul", precio_centimos: 5000 })
      .eq("id", id)
      .throwOnError();
    expect(await enLaBase(id)).toMatchObject({ titulo: "Lámpara azul", clave_titulo: "lampara asul" });
  });

  it("nadie cambia ni elimina la de otra persona", async () => {
    const { id } = await publicar(ana);
    await beto.cliente.from("publicaciones").update({ titulo: "Hackeada" }).eq("id", id);
    await beto.cliente.from("publicaciones").delete().eq("id", id);
    await visitante.from("publicaciones").update({ titulo: "Hackeada" }).eq("id", id);
    await visitante.from("publicaciones").delete().eq("id", id);
    expect(await enLaBase(id)).toMatchObject({ titulo: "Lámpara de mesa" });
  });

  it.each([
    ["regalársela a otra persona", () => ({ vendedor_id: beto.id })],
    ["ponerle fecha de hoy para subir en la lista", () => ({ publicada_en: "2030-01-01" })],
    ["cambiar su enlace", () => ({ codigo: "aaaaaaaa" })],
    ["inventar cuándo se vendió", () => ({ vendida_en: "2020-01-01" })],
  ])("ni su dueña puede %s", async (_, cambio) => {
    const { id } = await publicar(ana);
    const { error } = await ana.cliente.from("publicaciones").update(cambio()).eq("id", id);
    expect(error?.code).toBe("42501");
  });

  it("al eliminarla desaparece también de los favoritos", async () => {
    const { id } = await publicar(ana);
    await beto.cliente.from("favoritos").insert({ publicacion_id: id }).throwOnError();
    await ana.cliente.from("publicaciones").delete().eq("id", id).throwOnError();
    expect(await local.sql("select * from favoritos where publicacion_id = $1", [id])).toEqual([]);
  });
});

describe("favoritos", () => {
  it("son privados: ni quien vende sabe quién guardó lo suyo", async () => {
    const { id } = await publicar(ana);
    await beto.cliente.from("favoritos").insert({ publicacion_id: id }).throwOnError();

    const ver = async (cliente: Cliente) => {
      const { data } = await cliente.from("favoritos").select("publicacion_id").eq("publicacion_id", id);
      return data;
    };
    expect(await ver(beto.cliente)).toHaveLength(1);
    expect(await ver(ana.cliente)).toEqual([]);
    expect(await ver(visitante)).toBeNull();
  });

  it("nadie guarda ni quita a nombre de otra persona", async () => {
    const { id } = await publicar(ana);
    const ajeno = await beto.cliente
      .from("favoritos")
      .insert({ publicacion_id: id, usuario_id: ana.id });
    expect(ajeno.error?.code).toBe("42501");
    expect((await visitante.from("favoritos").insert({ publicacion_id: id })).error?.code).toBe("42501");

    await beto.cliente.from("favoritos").insert({ publicacion_id: id }).throwOnError();
    await ana.cliente.from("favoritos").delete().eq("publicacion_id", id);
    expect(await local.sql("select 1 from favoritos where publicacion_id = $1", [id])).toHaveLength(1);
  });
});

describe("categorías", () => {
  it("cualquiera las ve y nadie las cambia desde la app", async () => {
    const { data } = await visitante.from("categorias").select("nombre").order("orden").throwOnError();
    expect(data.map((c) => c.nombre)).toEqual([
      "Ropa y moda",
      "Hogar y decoración",
      "Tecnología",
      "Muebles",
      "Deportes",
      "Bebés y niños",
      "Libros",
      "Vehículos y accesorios",
      "Otros",
    ]);
    const { error } = await ana.cliente.from("categorias").update({ nombre: "X" }).eq("id", "hogar");
    expect(error?.code).toBe("42501");
  });

  it("una nueva funciona sin tocar código", async () => {
    await local.sql(
      "insert into categorias (id, nombre, orden, icono) values ('mascotas', 'Mascotas', 20, 'M10,10H90')",
    );
    const { id } = await publicar(ana, { titulo: "Cama para perro", categoria_id: "mascotas" });
    const { data } = await visitante.rpc("buscar_publicaciones", { p_texto: "mascota" });
    expect(data?.map((p) => p.titulo)).toEqual(["Cama para perro"]);
    await local.sql("delete from publicaciones where id = $1", [id]);
  });

  it("el ícono no puede traer código", async () => {
    await expect(
      local.sql(
        `insert into categorias (id, nombre, orden, icono) values ('mala', 'Mala', 21, '"/><script>')`,
      ),
    ).rejects.toThrow("categorias_icono_check");
  });
});

describe("fotos de productos", () => {
  const bucket = ({ cliente }: Persona) => cliente.storage.from("publicaciones");

  it("cada quien sube, lista y borra solo en su carpeta", async () => {
    const nombre = nombreDeFoto();
    expect((await bucket(ana).upload(`${ana.id}/${nombre}.jpg`, foto("image/jpeg"))).error).toBeNull();
    expect((await bucket(ana).upload(`${ana.id}/${nombre}-mini`, foto())).error).toBeNull();
    expect((await bucket(beto).upload(`${ana.id}/intruso.jpg`, foto("image/jpeg"))).error).not.toBeNull();
    expect((await bucket(beto).list(ana.id)).data).toEqual([]);

    await bucket(beto).remove([`${ana.id}/${nombre}.jpg`]);
    const suyas = (await bucket(ana).list(ana.id)).data?.map(({ name }) => name).sort();
    expect(suyas).toEqual([`${nombre}-mini`, `${nombre}.jpg`]);
    expect((await bucket(ana).remove([`${ana.id}/${nombre}.jpg`, `${ana.id}/${nombre}-mini`])).data).toHaveLength(2);
  });

  it("rechaza archivos pesados o que no son foto, y a quien no tiene cuenta", async () => {
    const ruta = `${ana.id}/${nombreDeFoto()}`;
    expect((await bucket(ana).upload(`${ruta}.jpg`, foto("image/jpeg", 600_000))).error).not.toBeNull();
    expect((await bucket(ana).upload(`${ruta}.svg`, foto("image/svg+xml"))).error).not.toBeNull();
    const sinCuenta = await visitante.storage.from("publicaciones").upload(`${ruta}.jpg`, foto("image/jpeg"));
    expect(sinCuenta.error).not.toBeNull();
  });
});
