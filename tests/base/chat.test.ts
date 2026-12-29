// Quién puede escribir, leer y escuchar cada conversación. Corre las migraciones reales
// sobre un Postgres en memoria y usa el mismo cliente que la app, tiempo real incluido.
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { Database } from "@/lib/supabase/tipos";

import { encenderSupabaseLocal, type SupabaseLocal } from "../../herramientas/supabase-local.mjs";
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

let local: SupabaseLocal & { url: string };
let visitante: Cliente;
/** Vende. */
let rosa: Persona;
let luis: Persona;
let carla: Persona;

const id = () => crypto.randomUUID();

async function publicar({ cliente }: Persona, titulo = "Lámpara de mesa azul") {
  const { data } = await cliente
    .from("publicaciones")
    .insert({
      titulo,
      precio_centimos: 6500,
      categoria_id: "hogar",
      estado: "buen-estado",
      fotos: [nombreDeFoto()],
    })
    .select("id, codigo")
    .single()
    .throwOnError();
  return data;
}

const escribir = ({ cliente }: Persona, publicacion: string, texto = "¿Sigue disponible?", mensaje = id()) =>
  cliente.rpc("escribir_a_vendedor", { p_publicacion: publicacion, p_id: mensaje, p_texto: texto });

const responder = ({ cliente }: Persona, conversacion: string, texto = "Sí", mensaje = id()) =>
  cliente.rpc("enviar_mensaje", { p_conversacion: conversacion, p_id: mensaje, p_texto: texto });

const ver = async ({ cliente }: Persona, codigo: string) =>
  (await cliente.rpc("mis_conversaciones", { p_codigo: codigo }).throwOnError()).data[0];

const sinLeer = async ({ cliente }: Persona) =>
  (await cliente.rpc("mis_mensajes_sin_leer").throwOnError()).data;

/** Una conversación nueva entre Luis, que compra, y Rosa, que vende. */
async function conversar(texto?: string) {
  const publicacion = await publicar(rosa);
  const { data: codigo } = await escribir(luis, publicacion.id, texto).throwOnError();
  return { publicacion, ...(await ver(luis, codigo)) };
}

beforeAll(async () => {
  local = await encenderSupabaseLocal({ semillas: false, puerto: 0 });
  await sinTopes(local);
  visitante = nuevoCliente(local);
  rosa = await entrar(local, "rosa.prueba@demo.test");
  luis = await entrar(local, "luis.prueba@demo.test");
  carla = await entrar(local, "carla.prueba@demo.test");
  const lince = await idDistrito(local, "Lince");
  await crearPerfil(rosa.cliente, "Rosa Prueba", lince).throwOnError();
  await crearPerfil(luis.cliente, "Luis Prueba", lince).throwOnError();
  await crearPerfil(carla.cliente, "Carla Prueba", lince).throwOnError();
});

afterAll(() => local.cerrar());

// Los topes por minuto y por día se cuentan de verdad: cada prueba empieza sin historia.
beforeEach(() => local.sql("delete from conversaciones"));

describe("escribirle a quien vende", () => {
  it("abre una sola conversación por publicación, y lo que sigue va ahí", async () => {
    const { id: publicacion } = await publicar(rosa);
    const { data: primera } = await escribir(luis, publicacion).throwOnError();
    const { data: segunda } = await escribir(luis, publicacion, "¿Cuál es el precio final?").throwOnError();
    expect(primera).toMatch(/^[2-9a-z]{8}$/);
    expect(segunda).toBe(primera);

    const { data: deCarla } = await escribir(carla, publicacion).throwOnError();
    expect(deCarla).not.toBe(primera);
    expect(await ver(rosa, primera)).toMatchObject({
      soy_vendedor: true,
      persona_nombre: "Luis Prueba",
      titulo: "Lámpara de mesa azul",
      precio_centimos: 6500,
      mensajes: 2,
      sin_leer: 2,
      ultimo_texto: "¿Cuál es el precio final?",
      ultimo_mio: false,
    });
  });

  it("si internet se corta y el celular lo manda otra vez, no sale repetido", async () => {
    const { id: publicacion } = await publicar(rosa);
    const mensaje = id();
    const { data: codigo } = await escribir(luis, publicacion, "Hola", mensaje).throwOnError();
    expect((await escribir(luis, publicacion, "Hola", mensaje)).data).toBe(codigo);

    const conversacion = await ver(luis, codigo);
    const otro = id();
    const { data: enviado } = await responder(luis, conversacion.id, "¿Hola?", otro).throwOnError();
    const { data: repetido } = await responder(luis, conversacion.id, "¿Hola?", otro).throwOnError();
    expect(enviado).toMatchObject([{ numero: 2 }]);
    expect(repetido).toEqual(enviado);
    expect((await ver(luis, codigo)).mensajes).toBe(2);
  });

  it("no se puede en una publicación propia, en pausa, vendida o que no existe", async () => {
    const { id: publicacion } = await publicar(rosa);
    const intento = async (persona: Persona, cual = publicacion) =>
      (await escribir(persona, cual)).error?.message;
    expect(await intento(rosa)).toBe("no_disponible");
    expect(await intento(luis, id())).toBe("no_disponible");
    for (const situacion of ["pausada", "vendida"]) {
      await rosa.cliente.from("publicaciones").update({ situacion }).eq("id", publicacion).throwOnError();
      expect(await intento(luis)).toBe("no_disponible");
    }
  });

  it("no se puede sin cuenta ni sin haber completado el perfil", async () => {
    const { id: publicacion } = await publicar(rosa);
    const deVisita = await visitante.rpc("escribir_a_vendedor", {
      p_publicacion: publicacion, p_id: id(), p_texto: "Hola",
    });
    expect(deVisita.error?.code).toBe("42501");
    const sinPerfil = await entrar(local, "sin.perfil@demo.test");
    expect((await escribir(sinPerfil, publicacion)).error?.message).toContain("comprador_id_fkey");
  });

  it.each([
    ["vacío", ""],
    ["en blanco", " \n  "],
    ["de más de mil letras", "a".repeat(1001)],
  ])("la base rechaza un mensaje %s aunque alguien se salte la app", async (_, texto) => {
    const { id: publicacion } = await publicar(rosa);
    expect((await escribir(luis, publicacion, texto)).error?.message).toContain("texto_valido");
    // Y no queda una conversación vacía.
    expect(await local.sql("select from conversaciones")).toHaveLength(0);
  });
});

describe("quién lee qué", () => {
  it("solo quienes conversan: ni otra persona con cuenta ni quien está de visita", async () => {
    const conversacion = await conversar();
    const leer = async (cliente: Cliente) =>
      (await cliente.from("mensajes").select("texto").eq("conversacion_id", conversacion.id)).data;
    expect(await leer(luis.cliente)).toEqual([{ texto: "¿Sigue disponible?" }]);
    expect(await leer(rosa.cliente)).toEqual([{ texto: "¿Sigue disponible?" }]);
    expect(await leer(carla.cliente)).toEqual([]);
    expect(await leer(visitante)).toBeNull();

    expect((await carla.cliente.from("conversaciones").select("id")).data).toEqual([]);
    expect((await visitante.from("conversaciones").select("id")).error?.code).toBe("42501");
    expect(await ver(carla, conversacion.codigo)).toBeUndefined();
    expect((await visitante.rpc("mis_conversaciones")).error?.code).toBe("42501");
  });

  it("nadie más puede escribir en ella ni marcarla como leída", async () => {
    const conversacion = await conversar();
    expect((await responder(carla, conversacion.id)).error?.message).toBe("no_disponible");
    await carla.cliente.rpc("marcar_leidos", { p_conversacion: conversacion.id, p_hasta: 1 });
    expect(await ver(rosa, conversacion.codigo)).toMatchObject({ mensajes: 1, sin_leer: 1 });
  });

  it("ni quienes conversan pueden cambiar lo escrito, escribir por otro o borrar", async () => {
    const { id: conversacion } = await conversar();
    const mensajes = luis.cliente.from("mensajes");
    const falso = { id: id(), conversacion_id: conversacion, numero: 2, autor_id: rosa.id, texto: "Te lo regalo" };
    const intentos = await Promise.all([
      mensajes.insert(falso as never),
      mensajes.update({ texto: "Otra cosa" } as never).eq("conversacion_id", conversacion),
      mensajes.delete().eq("conversacion_id", conversacion),
      luis.cliente.from("conversaciones").update({ leidos_vendedor: 1 } as never).eq("id", conversacion),
      luis.cliente.from("conversaciones").delete().eq("id", conversacion),
      luis.cliente.from("conversaciones").select("avisado_vendedor"),
    ]);
    expect(intentos.map(({ error }) => error?.code)).toEqual(Array(6).fill("42501"));
  });
});

describe("visto y no leídos", () => {
  it("cuenta lo que falta leer y dice hasta dónde leyó la otra persona", async () => {
    const { id: conversacion, codigo } = await conversar();
    await responder(luis, conversacion, "¿Hola?").throwOnError();
    expect(await sinLeer(rosa)).toBe(2);
    expect(await sinLeer(luis)).toBe(0);
    expect((await ver(luis, codigo)).leidos_por_la_otra).toBe(0);

    await rosa.cliente.rpc("marcar_leidos", { p_conversacion: conversacion, p_hasta: 1 }).throwOnError();
    expect(await sinLeer(rosa)).toBe(1);
    // Ni hacia atrás ni más allá de lo que hay.
    await rosa.cliente.rpc("marcar_leidos", { p_conversacion: conversacion, p_hasta: 0 }).throwOnError();
    expect(await sinLeer(rosa)).toBe(1);
    await rosa.cliente.rpc("marcar_leidos", { p_conversacion: conversacion, p_hasta: 99 }).throwOnError();
    expect(await sinLeer(rosa)).toBe(0);
    expect((await ver(luis, codigo)).leidos_por_la_otra).toBe(2);
  });

  it("quien responde ya leyó lo anterior", async () => {
    const { id: conversacion, codigo } = await conversar();
    await responder(rosa, conversacion).throwOnError();
    expect(await sinLeer(rosa)).toBe(0);
    expect(await ver(luis, codigo)).toMatchObject({ sin_leer: 1, leidos_por_la_otra: 2 });
  });
});

it("la conversación sigue aunque la publicación se pause, se venda o se elimine", async () => {
  const { id: conversacion, codigo, publicacion } = await conversar();
  const cambiar = (situacion: string) =>
    rosa.cliente.from("publicaciones").update({ situacion }).eq("id", publicacion.id).throwOnError();

  await cambiar("pausada");
  await responder(luis, conversacion, "¿La vas a volver a poner?").throwOnError();
  expect(await ver(luis, codigo)).toMatchObject({ situacion: "pausada", precio_centimos: 6500 });
  // Escribir otra vez desde la publicación también llega a la misma.
  expect((await escribir(luis, publicacion.id)).data).toBe(codigo);

  await cambiar("vendida");
  expect(await ver(luis, codigo)).toMatchObject({ situacion: "vendida" });

  await rosa.cliente.from("publicaciones").delete().eq("id", publicacion.id).throwOnError();
  expect(await ver(luis, codigo)).toMatchObject({
    titulo: "Lámpara de mesa azul", publicacion_codigo: null, situacion: null, portada: null, mensajes: 3,
  });
  await responder(rosa, conversacion, "Ya no la vendo").throwOnError();
});

describe("topes, para que nadie moleste", () => {
  it("30 mensajes por minuto", async () => {
    const { id: conversacion } = await conversar();
    for (let i = 0; i < 29; i++) await responder(luis, conversacion, `${i}`).throwOnError();
    expect((await responder(luis, conversacion)).error?.message).toBe("demasiados_mensajes");
    // A la otra persona no le afecta.
    await responder(rosa, conversacion).throwOnError();
    await local.sql("update mensajes set enviado_en = enviado_en - interval '1 minute'");
    await responder(luis, conversacion).throwOnError();
  });

  it("20 conversaciones nuevas por día", async () => {
    await local.sql(
      `insert into conversaciones (titulo, comprador_id, vendedor_id)
       select 'Otra cosa', $1, $2 from generate_series(1, 20)`,
      [luis.id, rosa.id],
    );
    const { id: publicacion } = await publicar(rosa);
    expect((await escribir(luis, publicacion)).error?.message).toBe("demasiadas_conversaciones");
    await local.sql("update conversaciones set creada_en = creada_en - interval '1 day'");
    await escribir(luis, publicacion).throwOnError();
  });
});

describe("tiempo de respuesta en el perfil", () => {
  const minutos = async () => {
    const { data } = await visitante.from("perfiles").select("respuesta_minutos").eq("id", rosa.id).single();
    return data?.respuesta_minutos;
  };
  /** Rosa contesta la primera pregunta de una conversación que empezó hace un rato. */
  async function contestarDespuesDe(espera: number) {
    const { id: conversacion } = await conversar();
    await local.sql(
      "update conversaciones set creada_en = now() - make_interval(mins => $2) where id = $1",
      [conversacion, espera],
    );
    await responder(rosa, conversacion).throwOnError();
  }

  it("sale con tres conversaciones y es el valor del medio", async () => {
    await contestarDespuesDe(10);
    await contestarDespuesDe(300);
    expect(await minutos()).toBeNull();
    await contestarDespuesDe(20);
    expect(await minutos()).toBe(20);
  });

  it("dejar preguntas sin responder también cuenta", async () => {
    for (let i = 0; i < 2; i++) await conversar();
    await local.sql("update conversaciones set creada_en = now() - interval '3 days'");
    await conversar();
    await contestarDespuesDe(5);
    // Dos de hace tres días sin respuesta y una contestada. La de recién todavía no dice nada.
    expect(await minutos()).toBe(3 * 24 * 60);
  });
});

describe("tiempo real", () => {
  type Aviso = { evento: string; [dato: string]: unknown };

  /** Se conecta como la app. Devuelve lo que va llegando, o el motivo si no la dejan. */
  async function escuchar(persona: Persona, tema = `persona:${persona.id}`) {
    const cliente = createClient<Database>(local.url, local.clavePublica, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data } = await persona.cliente.auth.getSession();
    await cliente.realtime.setAuth(data.session!.access_token);
    const avisos: Aviso[] = [];
    const estado = await new Promise<string>((listo) => {
      cliente
        .channel(tema, { config: { private: true } })
        .on("broadcast", { event: "*" }, ({ event, payload }) => avisos.push({ evento: event, ...payload }))
        .subscribe((nuevo) => listo(nuevo));
    });
    return { avisos, estado, dejar: () => cliente.removeAllChannels() };
  }

  it("el mensaje y el visto les llegan a las dos personas, con lo que cada una falta leer", async () => {
    const [deLuis, deRosa] = [await escuchar(luis), await escuchar(rosa)];
    expect([deLuis.estado, deRosa.estado]).toEqual(["SUBSCRIBED", "SUBSCRIBED"]);

    const { id: conversacion, codigo } = await conversar();
    await expect.poll(() => deRosa.avisos).toEqual([
      expect.objectContaining({
        evento: "mensaje", conversacion: codigo, numero: 1, mio: false, texto: "¿Sigue disponible?", sin_leer: 1,
      }),
    ]);
    await expect.poll(() => deLuis.avisos).toEqual([
      expect.objectContaining({ evento: "mensaje", conversacion: codigo, mio: true, sin_leer: 0 }),
    ]);

    await rosa.cliente.rpc("marcar_leidos", { p_conversacion: conversacion, p_hasta: 1 }).throwOnError();
    await expect.poll(() => deLuis.avisos[1]).toMatchObject({ evento: "visto", mio: false, hasta: 1 });
    await expect.poll(() => deRosa.avisos[1]).toMatchObject({ evento: "visto", mio: true, sin_leer: 0 });
    await Promise.all([deLuis.dejar(), deRosa.dejar()]);
  });

  it("cuando se marca, se confirma o se reseña una venta, los dos se enteran", async () => {
    const { publicacion, codigo } = await conversar();
    const [deLuis, deRosa] = [await escuchar(luis), await escuchar(rosa)];
    const ventas = ({ avisos }: typeof deLuis) => avisos.filter(({ evento }) => evento === "venta");
    await rosa.cliente
      .rpc("marcar_vendida", {
        p_publicacion: publicacion.id, p_comprador: luis.id, p_mensaje: id(), p_texto: "¿Me confirmas?",
      })
      .throwOnError();
    await expect.poll(() => ventas(deLuis)).toEqual([{ evento: "venta", conversacion: codigo }]);
    const { venta_id } = await ver(luis, codigo);
    await luis.cliente
      .rpc("responder_venta", { p_venta: venta_id!, p_compro: true, p_mensaje: id(), p_texto: "Sí" })
      .throwOnError();
    await expect.poll(() => ventas(deRosa)).toHaveLength(2);
    await rosa.cliente.rpc("dejar_resena", { p_venta: venta_id!, p_estrellas: 5 }).throwOnError();
    await expect.poll(() => ventas(deLuis)).toHaveLength(3);
    await Promise.all([deLuis.dejar(), deRosa.dejar()]);
  });

  it("a quien dijo que no, se le quita la pregunta cuando eligen a otra persona", async () => {
    const { publicacion } = await conversar();
    const { data: otra } = await escribir(carla, publicacion.id, "¿Sigue disponible?").throwOnError();
    const marcar = (comprador: Persona) =>
      rosa.cliente
        .rpc("marcar_vendida", {
          p_publicacion: publicacion.id, p_comprador: comprador.id, p_mensaje: id(), p_texto: "¿Confirmas?",
        })
        .throwOnError();
    await marcar(luis);
    const [{ id: venta }] = (await local.sql(
      "select id from public.ventas where publicacion_id = $1", [publicacion.id],
    )) as { id: string }[];
    await luis.cliente
      .rpc("responder_venta", { p_venta: venta, p_compro: false, p_mensaje: id(), p_texto: "No fui yo" })
      .throwOnError();
    const [deLuis, deCarla] = [await escuchar(luis), await escuchar(carla)];
    await marcar(carla);
    await expect.poll(() => deLuis.avisos.filter(({ evento }) => evento === "venta")).toHaveLength(1);
    await expect
      .poll(() => deCarla.avisos.filter(({ evento }) => evento === "venta"))
      .toEqual([{ evento: "venta", conversacion: otra }]);
    await Promise.all([deLuis.dejar(), deCarla.dejar()]);
  });

  it("nadie puede escuchar el canal de otra persona", async () => {
    const espia = await escuchar(carla, `persona:${rosa.id}`);
    expect(espia.estado).toBe("CHANNEL_ERROR");
    await conversar();
    expect(espia.avisos).toEqual([]);
    await espia.dejar();
  });

  it("nadie puede hacerse pasar por la app y enviar por un canal", async () => {
    const politicas = await local.sql("select cmd from pg_policies where schemaname = 'realtime'");
    expect(politicas).toEqual([{ cmd: "SELECT" }]);
  });
});
