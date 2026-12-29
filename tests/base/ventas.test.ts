// A quién se le vendió, quién lo confirma y quién puede reseñar a quién.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { crearSupabaseLocal, type SupabaseLocal } from "../../herramientas/supabase-local.mjs";
import {
  decir,
  nuevaPersona,
  nuevoCliente,
  preguntar,
  publicarAlgo,
  sinTopes,
  verConversacion,
  type Cliente,
  type Persona,
} from "./ayudas";

let local: SupabaseLocal;
let visitante: Cliente;
/** Vende. */
let rosa: Persona;
let luis: Persona;
let carla: Persona;

beforeAll(async () => {
  local = await crearSupabaseLocal({ semillas: false });
  await sinTopes(local);
  visitante = nuevoCliente(local);
  [rosa, luis, carla] = [
    await nuevaPersona(local, "Rosa Prueba"),
    await nuevaPersona(local, "Luis Prueba"),
    await nuevaPersona(local, "Carla Prueba"),
  ];
});
afterAll(() => local.cerrar());
beforeEach(async () => {
  for (const tabla of ["ventas", "conversaciones", "publicaciones"]) await local.sql(`delete from ${tabla}`);
});

const vender = ({ cliente }: Persona, publicacion: string, comprador?: string) =>
  cliente.rpc("marcar_vendida", {
    p_publicacion: publicacion,
    ...(comprador && {
      p_comprador: comprador, p_mensaje: crypto.randomUUID(), p_texto: "¿Me confirmas la compra?",
    }),
  });

const responder = ({ cliente }: Persona, venta: string, compro: boolean) =>
  cliente.rpc("responder_venta", {
    p_venta: venta,
    p_compro: compro,
    p_mensaje: crypto.randomUUID(),
    p_texto: compro ? "Sí, lo compré" : "No fui yo",
  });

const resenar = ({ cliente }: Persona, venta: string, estrellas = 5, texto?: string) =>
  cliente.rpc("dejar_resena", { p_venta: venta, p_estrellas: estrellas, p_texto: texto });

const ventasDe = async ({ cliente }: Persona) =>
  (await cliente.rpc("mis_ventas").throwOnError()).data;

const situacionDe = async (publicacion: string) =>
  (await local.sql<{ situacion: string }>("select situacion from publicaciones where id = $1", [publicacion]))[0]
    .situacion;

const perfilDe = async ({ id }: Persona) =>
  (await visitante.from("perfiles").select("resenas_total, resenas_promedio").eq("id", id).single()).data;

/** Rosa vende algo y Luis y Carla le preguntan por eso. */
async function conInteresados() {
  const { id: publicacion } = await publicarAlgo(rosa);
  const { codigo } = await preguntar(luis, publicacion);
  await preguntar(carla, publicacion);
  return { publicacion, codigo };
}

/** Rosa marca que se la vendió a Luis. */
async function conVenta() {
  const datos = await conInteresados();
  await vender(rosa, datos.publicacion, luis.id).throwOnError();
  return { ...datos, venta: (await ventasDe(luis))[0].id };
}

async function confirmada() {
  const datos = await conVenta();
  await responder(luis, datos.venta, true).throwOnError();
  return datos;
}

describe("marcar como vendida", () => {
  it("a alguien que le escribió: le llega un mensaje y la venta queda por confirmar", async () => {
    const { publicacion, codigo } = await conInteresados();
    await vender(rosa, publicacion, luis.id).throwOnError();
    expect(await situacionDe(publicacion)).toBe("vendida");
    expect(await verConversacion(luis, codigo)).toMatchObject({
      situacion: "vendida",
      venta_situacion: "por-confirmar",
      venta_resenada: false,
      ultimo_texto: "¿Me confirmas la compra?",
      sin_leer: 1,
    });
    expect(await ventasDe(rosa)).toMatchObject([
      { soy_vendedor: true, persona_nombre: "Luis Prueba", titulo: "Lámpara de mesa azul", precio_centimos: 6500 },
    ]);
    expect(await ventasDe(carla)).toEqual([]);
  });

  it("por otro lado: queda vendida y sin comprador", async () => {
    const { publicacion } = await conInteresados();
    await vender(rosa, publicacion).throwOnError();
    expect(await situacionDe(publicacion)).toBe("vendida");
    expect(await ventasDe(rosa)).toEqual([]);
  });

  it("dos toques seguidos no la marcan dos veces", async () => {
    const { publicacion, codigo } = await conInteresados();
    await vender(rosa, publicacion, luis.id).throwOnError();
    await vender(rosa, publicacion, luis.id).throwOnError();
    expect(await ventasDe(rosa)).toHaveLength(1);
    expect((await verConversacion(luis, codigo)).mensajes).toBe(2);
  });

  it("si se equivocó de persona, la cambia mientras no hayan confirmado", async () => {
    const { publicacion, codigo } = await conVenta();
    await vender(rosa, publicacion, carla.id).throwOnError();
    expect(await ventasDe(luis)).toEqual([]);
    expect((await verConversacion(luis, codigo)).venta_id).toBeNull();
    expect(await ventasDe(carla)).toMatchObject([{ situacion: "por-confirmar" }]);
    await vender(rosa, publicacion).throwOnError();
    expect(await ventasDe(carla)).toEqual([]);
    expect(await situacionDe(publicacion)).toBe("vendida");
  });

  it("no se puede elegir a quien nunca preguntó, ni vender lo de otra persona", async () => {
    const { id: publicacion } = await publicarAlgo(rosa);
    const { error } = await vender(rosa, publicacion, luis.id);
    expect(error?.message).toBe("no_disponible");
    expect(await situacionDe(publicacion)).toBe("activa");
    await preguntar(luis, publicacion);
    expect((await vender(luis, publicacion, luis.id)).error?.message).toBe("no_disponible");
    expect((await visitante.rpc("marcar_vendida", { p_publicacion: publicacion })).error?.code).toBe("42501");
  });

  it("nadie escribe ventas ni reseñas directo en las tablas", async () => {
    const { venta } = await confirmada();
    const intentos = await Promise.all([
      luis.cliente.from("ventas" as never).insert({ vendedor_id: rosa.id, comprador_id: luis.id } as never),
      luis.cliente.from("ventas" as never).update({ situacion: "rechazada" } as never).eq("id", venta),
      luis.cliente.from("resenas").insert({ autor_id: luis.id, sobre_id: rosa.id, estrellas: 5 } as never),
      luis.cliente.from("resenas").update({ estrellas: 5 } as never).eq("sobre_id", luis.id),
      luis.cliente.from("resenas").delete().eq("sobre_id", luis.id),
      rosa.cliente.from("perfiles").update({ resenas_total: 99, resenas_promedio: 5 }).eq("id", rosa.id),
    ]);
    expect(intentos.map(({ error }) => error?.code)).toEqual(Array(6).fill("42501"));
  });
});

describe("confirmar", () => {
  it("solo quien compra, y su respuesta llega al chat", async () => {
    const { venta, codigo } = await conVenta();
    for (const persona of [rosa, carla]) {
      expect((await responder(persona, venta, true)).error?.message).toBe("no_disponible");
    }
    await responder(luis, venta, true).throwOnError();
    expect(await verConversacion(rosa, codigo)).toMatchObject({
      venta_situacion: "confirmada", ultimo_texto: "Sí, lo compré", ultimo_mio: false,
    });
    expect((await responder(luis, venta, false)).error?.message).toBe("venta_confirmada");
  });

  it("si dijo que no por error, puede decir que sí", async () => {
    const { venta, publicacion } = await conVenta();
    await responder(luis, venta, false).throwOnError();
    expect(await ventasDe(rosa)).toMatchObject([{ situacion: "rechazada" }]);
    expect(await ventasDe(luis)).toEqual([]);
    // Que no le pregunten lo mismo otra vez.
    expect((await vender(rosa, publicacion, luis.id)).error?.message).toBe("dijo_que_no");
    await responder(luis, venta, true).throwOnError();
    expect(await ventasDe(rosa)).toMatchObject([{ situacion: "confirmada" }]);
  });

  it("si dijo que no y ya se la marcaron a otra persona, es tarde", async () => {
    const { venta, publicacion, codigo } = await conVenta();
    await responder(luis, venta, false).throwOnError();
    await vender(rosa, publicacion, carla.id).throwOnError();
    expect((await responder(luis, venta, true)).error?.message).toBe("no_disponible");
    // Y su «no» deja de aparecer en los dos lados.
    expect((await verConversacion(luis, codigo)).venta_situacion).toBeNull();
    expect(await ventasDe(rosa)).toMatchObject([{ persona_nombre: "Carla Prueba" }]);
  });

  it("volver a ponerla a la venta deshace lo que nadie confirmó, pero no una venta confirmada", async () => {
    const devolver = (id: string) =>
      rosa.cliente.from("publicaciones").update({ situacion: "activa" }).eq("id", id);
    const { publicacion } = await conVenta();
    await devolver(publicacion).throwOnError();
    expect(await ventasDe(luis)).toEqual([]);
    expect(await situacionDe(publicacion)).toBe("activa");

    const otra = await confirmada();
    expect((await devolver(otra.publicacion)).error?.message).toBe("venta_confirmada");
    expect((await vender(rosa, otra.publicacion, carla.id)).error?.message).toBe("venta_confirmada");
    expect(await situacionDe(otra.publicacion)).toBe("vendida");
  });
});

describe("reseñas", () => {
  it("solo los dos, una por venta, y recién cuando se confirmó", async () => {
    const { venta } = await conVenta();
    expect((await resenar(rosa, venta)).error?.message).toBe("no_disponible");
    await responder(luis, venta, true).throwOnError();
    expect((await resenar(carla, venta)).error?.message).toBe("no_disponible");

    const { data: codigo } = await resenar(luis, venta, 4, "Todo como en las fotos").throwOnError();
    expect(codigo).toMatch(/^[2-9a-z]{8}$/);
    await resenar(luis, venta, 1).throwOnError();
    await resenar(rosa, venta, 5).throwOnError();
    const { data } = await visitante
      .from("resenas")
      .select("estrellas, texto, autor_vendio, autor:perfiles!resenas_autor_id_fkey(nombre)")
      .in("sobre_id", [rosa.id, luis.id])
      .order("estrellas")
      .throwOnError();
    expect(data).toEqual([
      { estrellas: 4, texto: "Todo como en las fotos", autor_vendio: false, autor: { nombre: "Luis Prueba" } },
      { estrellas: 5, texto: null, autor_vendio: true, autor: { nombre: "Rosa Prueba" } },
    ]);
    expect((await ventasDe(rosa))[0]).toMatchObject({
      mis_estrellas: 5, sus_estrellas: 4, su_texto: "Todo como en las fotos",
    });
  });

  it("el promedio del perfil sale de las reseñas que se ven", async () => {
    const beto = await nuevaPersona(local, "Beto Prueba");
    for (const [estrellas, comprador] of [[5, luis], [4, carla]] as const) {
      const { id } = await publicarAlgo(beto);
      await preguntar(comprador, id);
      await vender(beto, id, comprador.id).throwOnError();
      const [{ id: venta }] = await ventasDe(beto);
      await responder(comprador, venta, true).throwOnError();
      await resenar(comprador, venta, estrellas).throwOnError();
    }
    expect(await perfilDe(beto)).toEqual({ resenas_total: 2, resenas_promedio: 4.5 });
    await local.sql("update resenas set retirada_en = now() where sobre_id = $1 and estrellas = 4", [beto.id]);
    expect(await perfilDe(beto)).toEqual({ resenas_total: 1, resenas_promedio: 5 });
    const { data } = await visitante.from("resenas").select("estrellas").eq("sobre_id", beto.id);
    expect(data).toEqual([{ estrellas: 5 }]);
  });

  it.each([
    ["sin estrellas", 0, undefined],
    ["con seis", 6, undefined],
    ["con un texto larguísimo", 5, "a".repeat(301)],
    ["con un teléfono", 5, "Llámalo al 987 654 321"],
    ["con un enlace", 5, "Mira https://ejemplo.pe"],
  ])("la base rechaza una %s", async (_, estrellas, texto) => {
    const { venta } = await confirmada();
    expect((await resenar(luis, venta, estrellas, texto)).error?.message).toContain("resenas_");
  });

  it("de qué venta es no lo ve nadie", async () => {
    const { error } = await visitante.from("resenas").select("venta_id" as "id");
    expect(error?.code).toBe("42501");
  });

  it("si eliminan la publicación, la venta y sus reseñas siguen", async () => {
    const { venta, publicacion } = await conVenta();
    await rosa.cliente.from("publicaciones").delete().eq("id", publicacion).throwOnError();
    await responder(luis, venta, true).throwOnError();
    await resenar(luis, venta).throwOnError();
    const [suya] = await ventasDe(luis);
    expect(suya).toMatchObject({ titulo: "Lámpara de mesa azul", portada: null, mis_estrellas: 5 });
  });

  it("si quien la escribió cierra su cuenta, quedan solo las estrellas", async () => {
    const dora = await nuevaPersona(local, "Dora Prueba");
    const { id } = await publicarAlgo(rosa);
    await preguntar(dora, id);
    await vender(rosa, id, dora.id).throwOnError();
    const [{ id: venta }] = await ventasDe(dora);
    await responder(dora, venta, true).throwOnError();
    await resenar(dora, venta, 2, "Llegó tarde").throwOnError();
    const antes = await perfilDe(rosa);
    await dora.cliente.rpc("borrar_mi_cuenta").throwOnError();
    const { data } = await visitante
      .from("resenas").select("autor_id, estrellas, texto").eq("sobre_id", rosa.id).is("autor_id", null);
    expect(data).toEqual([{ autor_id: null, estrellas: 2, texto: null }]);
    expect(await perfilDe(rosa)).toEqual(antes);
  });
});

it("seguir conversando no cambia la venta", async () => {
  const { venta, codigo } = await conVenta();
  const { id } = await verConversacion(luis, codigo);
  await decir(luis, id, "Gracias").throwOnError();
  expect(await verConversacion(rosa, codigo)).toMatchObject({ venta_id: venta, venta_situacion: "por-confirmar" });
});
