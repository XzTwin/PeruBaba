// A quién se le avisa de un mensaje, y quién puede ver a dónde.
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { Database } from "@/lib/supabase/tipos";

import { crearSupabaseLocal, type SupabaseLocal } from "../../herramientas/supabase-local.mjs";
import {
  crearPerfil,
  entrar,
  idDistrito,
  nombreDeFoto,
  type Cliente,
  type Persona,
} from "./ayudas";

let local: SupabaseLocal;
let servidor: Cliente;
/** Vende. */
let rosa: Persona;
let luis: Persona;
let publicacion: string;
/** De Luis con Rosa, sobre lo mismo en todas las pruebas. */
let conversacion: string;

const escribir = async (texto: string) => {
  const mensaje = crypto.randomUUID();
  await luis.cliente
    .rpc("escribir_a_vendedor", { p_publicacion: publicacion, p_id: mensaje, p_texto: texto })
    .throwOnError();
  [{ conversacion_id: conversacion }] = await local.sql<{ conversacion_id: string }>(
    "select conversacion_id from mensajes where id = $1",
    [mensaje],
  );
  return mensaje;
};
const leer = (persona: Persona) =>
  persona.cliente.rpc("marcar_leidos", { p_conversacion: conversacion, p_hasta: 99 }).throwOnError();
/** Como si todo lo escrito hasta ahora fuera de hace un rato. */
const dejarPasar = (minutos: number) =>
  local.sql("update mensajes set enviado_en = enviado_en - make_interval(mins => $1)", [minutos]);

beforeAll(async () => {
  local = await crearSupabaseLocal({ semillas: false });
  servidor = createClient<Database>("http://127.0.0.1:54321", local.claveSecreta, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (entrada, opciones) => local.atender(new Request(entrada, opciones)) },
  });
  rosa = await entrar(local, "rosa.prueba@demo.test");
  luis = await entrar(local, "luis.prueba@demo.test");
  const lince = await idDistrito(local, "Lince");
  await crearPerfil(rosa.cliente, "Rosa Prueba", lince).throwOnError();
  await crearPerfil(luis.cliente, "Luis Prueba", lince).throwOnError();
  const { data } = await rosa.cliente
    .from("publicaciones")
    .insert({
      titulo: "Lámpara azul", precio_centimos: 6500, categoria_id: "hogar", estado: "nuevo", fotos: [nombreDeFoto()],
    })
    .select("id")
    .single()
    .throwOnError();
  publicacion = data.id;
});

afterAll(() => local.cerrar());

beforeEach(async () => {
  await local.sql("delete from conversaciones");
  await local.sql("delete from dispositivos");
  await local.sql("update perfiles_privados set correo_enviado_en = null, avisos_correo = true");
});

describe("en el celular", () => {
  const equipo = (nombre: string) => ({
    p_endpoint: `https://avisos.example/${nombre}`,
    p_clave: "B".repeat(87),
    p_secreto: "s".repeat(22),
  });
  const guardar = (persona: Persona, nombre: string) =>
    persona.cliente.rpc("guardar_dispositivo", equipo(nombre)).throwOnError();
  const avisos = async (mensaje: string) =>
    (await servidor.rpc("avisos_de_mensaje", { p_mensaje: mensaje }).throwOnError()).data;

  it("avisa en todos los equipos de quien recibe, y en ninguno de quien escribe", async () => {
    await guardar(rosa, "celular");
    await guardar(rosa, "laptop");
    await guardar(luis, "de-luis");
    const mensaje = await escribir("¿Sigue disponible?");
    const lista = await avisos(mensaje);
    expect(lista.map(({ endpoint }) => endpoint).sort()).toEqual([
      "https://avisos.example/celular",
      "https://avisos.example/laptop",
    ]);
    expect(lista[0]).toMatchObject({
      de: "Luis Prueba", titulo: "Lámpara azul", texto: "¿Sigue disponible?", conversacion: expect.any(String),
    });
  });

  it("no avisa de lo que ya leyó", async () => {
    await guardar(rosa, "celular");
    const mensaje = await escribir("Hola");
    await leer(rosa);
    expect(await avisos(mensaje)).toEqual([]);
  });

  it("si en el mismo navegador entra otra persona, los avisos pasan a ser suyos", async () => {
    await guardar(luis, "prestado");
    await guardar(rosa, "prestado");
    // Quien ya no lo usa no puede quitárselo.
    await luis.cliente.rpc("quitar_dispositivo", { p_endpoint: equipo("prestado").p_endpoint }).throwOnError();
    expect(await avisos(await escribir("Hola"))).toHaveLength(1);
    await rosa.cliente.rpc("quitar_dispositivo", { p_endpoint: equipo("prestado").p_endpoint }).throwOnError();
    expect(await avisos(await escribir("¿Hola?"))).toEqual([]);
  });

  it("guarda diez equipos por persona como máximo: se queda con los últimos", async () => {
    for (let i = 0; i < 11; i++) await guardar(rosa, `equipo-${i}`);
    const guardados = await local.sql<{ endpoint: string }>("select endpoint from dispositivos");
    expect(guardados).toHaveLength(10);
    expect(guardados.map(({ endpoint }) => endpoint)).not.toContain("https://avisos.example/equipo-0");
  });

  it.each([
    ["una dirección que no es de una web", { p_endpoint: "javascript:alert(1)" }, "endpoint_valido"],
    ["una clave que no es una clave", { p_clave: "corta" }, "claves_validas"],
  ])("la base rechaza %s", async (_, cambio, regla) => {
    const { error } = await rosa.cliente.rpc("guardar_dispositivo", { ...equipo("x"), ...cambio });
    expect(error?.message).toContain(regla);
  });

  it("nadie ve los equipos de nadie", async () => {
    await guardar(rosa, "celular");
    for (const { cliente } of [rosa, luis]) {
      expect((await cliente.from("dispositivos").select("endpoint")).error?.code).toBe("42501");
    }
  });
});

describe("por correo", () => {
  const pendientes = async (minutos = 10) =>
    (await servidor.rpc("correos_pendientes", { p_minutos: minutos }).throwOnError()).data;
  const anotar = () =>
    servidor
      .rpc("anotar_correo", { p_persona: rosa.id, p_conversaciones: [conversacion] })
      .throwOnError();
  /** Pasa la hora que se espera entre un correo y otro. */
  const pasarLaHora = () =>
    local.sql("update perfiles_privados set correo_enviado_en = correo_enviado_en - interval '61 minutes'");

  it("solo si después de un rato sigue sin leer, y con el primer mensaje que no vio", async () => {
    await escribir("¿Sigue disponible?");
    expect(await pendientes()).toEqual([]);
    await dejarPasar(11);
    await escribir("¿Hola?");
    expect(await pendientes()).toEqual([
      expect.objectContaining({
        persona_id: rosa.id, correo: "rosa.prueba@demo.test", nombre: "Rosa Prueba", de: "Luis Prueba",
        titulo: "Lámpara azul", primero: 1, texto: "¿Sigue disponible?", sin_leer: 2,
      }),
    ]);
    await leer(rosa);
    expect(await pendientes()).toEqual([]);
  });

  it("uno solo por conversación hasta que lea", async () => {
    await escribir("Hola");
    await dejarPasar(11);
    await anotar();
    await escribir("¿Hola?");
    await dejarPasar(11);
    await pasarLaHora();
    expect(await pendientes()).toEqual([]);

    await leer(rosa);
    await escribir("¿Me avisas?");
    await dejarPasar(11);
    expect(await pendientes()).toMatchObject([{ primero: 3, texto: "¿Me avisas?", sin_leer: 1 }]);
  });

  it("uno por hora como máximo, aunque escriban por varias cosas", async () => {
    await escribir("Hola");
    await dejarPasar(11);
    await local.sql("update perfiles_privados set correo_enviado_en = now() where id = $1", [rosa.id]);
    expect(await pendientes()).toEqual([]);
    await pasarLaHora();
    expect(await pendientes()).toHaveLength(1);
  });

  it("no manda novedades viejas ni a quien los apagó", async () => {
    await escribir("Hola");
    await dejarPasar(11);
    await rosa.cliente.from("perfiles_privados").update({ avisos_correo: false }).eq("id", rosa.id).throwOnError();
    expect(await pendientes()).toEqual([]);
    await rosa.cliente.from("perfiles_privados").update({ avisos_correo: true }).eq("id", rosa.id).throwOnError();
    expect(await pendientes()).toHaveLength(1);
    await local.sql("update conversaciones set ultimo_en = now() - interval '3 days'");
    expect(await pendientes()).toEqual([]);
  });

  it("cada quien cambia solo su preferencia, y nada más", async () => {
    await luis.cliente.from("perfiles_privados").update({ avisos_correo: false }).eq("id", rosa.id).throwOnError();
    const [fila] = await local.sql("select avisos_correo from perfiles_privados where id = $1", [rosa.id]);
    expect(fila).toEqual({ avisos_correo: true });
    const { error } = await luis.cliente
      .from("perfiles_privados")
      .update({ terminos_version: "otra" })
      .eq("id", luis.id);
    expect(error?.code).toBe("42501");
  });
});

it("lo que usa el servidor para avisar no se puede llamar con una cuenta", async () => {
  const id = crypto.randomUUID();
  const intentos = await Promise.all([
    luis.cliente.rpc("avisos_de_mensaje", { p_mensaje: id }),
    luis.cliente.rpc("correos_pendientes"),
    luis.cliente.rpc("anotar_correo", { p_persona: rosa.id, p_conversaciones: [id] }),
  ]);
  expect(intentos.map(({ error }) => error?.code)).toEqual(["42501", "42501", "42501"]);
});
