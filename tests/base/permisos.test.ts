// Quién puede leer y cambiar qué. Corre las migraciones reales sobre un Postgres
// en memoria y usa el mismo cliente que la app.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Database } from "@/lib/supabase/tipos";

import { crearSupabaseLocal, type SupabaseLocal } from "../../herramientas/supabase-local.mjs";

type Cliente = SupabaseClient<Database>;

let local: SupabaseLocal;
let visitante: Cliente;
let ana: { cliente: Cliente; id: string };
let beto: { cliente: Cliente; id: string };
let idLince: string;

const nuevoCliente = () =>
  createClient<Database>("http://127.0.0.1:54321", local.clavePublica, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (entrada, opciones) => local.atender(new Request(entrada, opciones)) },
  });

async function entrar(correo: string) {
  const cliente = nuevoCliente();
  await cliente.auth.signInWithOtp({ email: correo });
  const { data, error } = await cliente.auth.verifyOtp({
    email: correo,
    token: local.ultimoCodigo(correo)!,
    type: "email",
  });
  if (error) throw error;
  return { cliente, id: data.user!.id };
}

const crearPerfil = (cliente: Cliente, nombre: string) =>
  cliente.rpc("crear_mi_perfil", {
    p_nombre: nombre,
    p_distrito_id: idLince,
    p_terminos_version: "prueba-1",
  });

const foto = (tipo = "image/webp", bytes = 2_000) => new Blob([new Uint8Array(bytes)], { type: tipo });

beforeAll(async () => {
  local = await crearSupabaseLocal();
  visitante = nuevoCliente();
  const [lince] = await local.sql<{ id: string }>("select id from distritos where nombre = 'Lince'");
  idLince = lince.id;
  ana = await entrar("ana.prueba@demo.test");
  beto = await entrar("beto.prueba@demo.test");
  await crearPerfil(ana.cliente, "Ana Prueba").throwOnError();
  await crearPerfil(beto.cliente, "Beto Prueba").throwOnError();
});

afterAll(() => local.cerrar());

describe("quien no tiene cuenta", () => {
  it("ve los 50 distritos: 43 de Lima y 7 del Callao", async () => {
    const { data } = await visitante.from("distritos").select("provincia").throwOnError();
    expect(data).toHaveLength(50);
    expect(data.filter((d) => d.provincia === "Callao")).toHaveLength(7);
  });

  it("ve perfiles, pero ningún dato privado", async () => {
    const { data } = await visitante
      .from("perfiles")
      .select("*")
      .eq("id", ana.id)
      .single()
      .throwOnError();
    expect(Object.keys(data).sort()).toEqual([
      "actualizado_en",
      "codigo",
      "creado_en",
      "distrito_id",
      "foto_path",
      "id",
      "nombre",
      "resenas_promedio",
      "resenas_total",
      "respuesta_minutos",
      "vende_desde",
      "verificado_en",
    ]);
  });

  it("no puede leer la tabla privada", async () => {
    const { data, error } = await visitante.from("perfiles_privados").select("*");
    expect(error?.code).toBe("42501");
    expect(data).toBeNull();
  });

  it("no puede crear, cambiar ni borrar perfiles", async () => {
    const crear = await visitante
      .from("perfiles")
      .insert({ id: crypto.randomUUID(), nombre: "Intruso", distrito_id: idLince });
    const cambiar = await visitante.from("perfiles").update({ nombre: "X Y" }).eq("id", ana.id);
    const borrar = await visitante.from("perfiles").delete().eq("id", ana.id);
    expect([crear, cambiar, borrar].map((r) => r.error?.code)).toEqual(["42501", "42501", "42501"]);
  });

  it("no puede usar las acciones de una cuenta", async () => {
    expect((await crearPerfil(visitante, "Intruso")).error?.code).toBe("42501");
    expect((await visitante.rpc("activar_ventas")).error?.code).toBe("42501");
  });

  it("no puede subir fotos", async () => {
    const { error } = await visitante.storage.from("avatares").upload(`${ana.id}/x.webp`, foto());
    expect(error).not.toBeNull();
  });
});

describe("crear el perfil", () => {
  it("tocar el botón dos veces no crea dos perfiles ni cambia el primero", async () => {
    const primero = await crearPerfil(ana.cliente, "Ana Prueba");
    const segundo = await crearPerfil(ana.cliente, "Otro Nombre");
    expect(segundo.data).toBe(primero.data);
    const { data } = await visitante.from("perfiles").select("nombre").eq("id", ana.id);
    expect(data).toEqual([{ nombre: "Ana Prueba" }]);
  });

  it("guarda qué versión de los términos se aceptó", async () => {
    const { data } = await ana.cliente.from("perfiles_privados").select("*").throwOnError();
    expect(data).toEqual([
      { id: ana.id, terminos_version: "prueba-1", terminos_aceptados_en: expect.any(String) },
    ]);
  });

  it.each(["Llámame 987654321", "ana@correo.com", "web.com/ana", "A", "<b>Ana</b>", "x".repeat(41)])(
    "rechaza el nombre «%s» aunque alguien se salte la app",
    async (nombre) => {
      const { error } = await ana.cliente.from("perfiles").update({ nombre }).eq("id", ana.id);
      expect(error).not.toBeNull();
    },
  );
});

describe("una persona con cuenta", () => {
  it("cambia su nombre y su distrito", async () => {
    const { data } = await ana.cliente
      .from("perfiles")
      .update({ nombre: "Ana María" })
      .eq("id", ana.id)
      .select("nombre")
      .throwOnError();
    expect(data).toEqual([{ nombre: "Ana María" }]);
  });

  it("no puede cambiar el perfil de otra", async () => {
    await ana.cliente.from("perfiles").update({ nombre: "Hackeado" }).eq("id", beto.id);
    const { data } = await visitante.from("perfiles").select("nombre").eq("id", beto.id);
    expect(data).toEqual([{ nombre: "Beto Prueba" }]);
  });

  it.each([
    ["el sello Verificado", { verificado_en: new Date().toISOString() }],
    ["las estrellas", { resenas_total: 99, resenas_promedio: 5 }],
    ["el tiempo de respuesta", { respuesta_minutos: 1 }],
    ["el código de su enlace", { codigo: "aaaaaaaa" }],
    ["la fecha en que empezó a vender", { vende_desde: "2020-01-01" }],
  ])("no puede ponerse %s", async (_, cambio) => {
    const { error } = await ana.cliente.from("perfiles").update(cambio).eq("id", ana.id);
    expect(error?.code).toBe("42501");
  });

  it("no puede borrar perfiles, ni el suyo", async () => {
    const { error } = await ana.cliente.from("perfiles").delete().eq("id", ana.id);
    expect(error?.code).toBe("42501");
  });

  it("no ve los datos privados de otra", async () => {
    const { data } = await ana.cliente.from("perfiles_privados").select("*").eq("id", beto.id);
    expect(data).toEqual([]);
  });

  it("activa sus ventas una sola vez y conserva la fecha", async () => {
    const { data: primera } = await ana.cliente.rpc("activar_ventas").throwOnError();
    const { data: segunda } = await ana.cliente.rpc("activar_ventas").throwOnError();
    expect(primera).toBeTruthy();
    expect(segunda).toBe(primera);
    const { data } = await visitante.from("perfiles").select("vende_desde").eq("id", beto.id);
    expect(data).toEqual([{ vende_desde: null }]);
  });
});

describe("fotos de perfil", () => {
  it("cada quien sube y borra en su carpeta", async () => {
    const bucket = ana.cliente.storage.from("avatares");
    expect((await bucket.upload(`${ana.id}/a.webp`, foto())).error).toBeNull();
    expect((await bucket.remove([`${ana.id}/a.webp`])).data).toHaveLength(1);
  });

  it("nadie sube ni borra en la carpeta de otra persona", async () => {
    const bucket = ana.cliente.storage.from("avatares");
    expect((await bucket.upload(`${beto.id}/a.webp`, foto())).error).not.toBeNull();

    await beto.cliente.storage.from("avatares").upload(`${beto.id}/b.webp`, foto());
    await bucket.remove([`${beto.id}/b.webp`]);
    const guardadas = await local.sql("select name from storage.objects where owner_id = $1", [
      beto.id,
    ]);
    expect(guardadas).toEqual([{ name: `${beto.id}/b.webp` }]);
  });

  it("nadie usa como suya la foto de otra persona", async () => {
    const { error } = await ana.cliente
      .from("perfiles")
      .update({ foto_path: `${beto.id}/b.webp` })
      .eq("id", ana.id);
    expect(error).not.toBeNull();
  });

  it("rechaza archivos que no son foto o que pesan demasiado", async () => {
    const bucket = ana.cliente.storage.from("avatares");
    const pdf = await bucket.upload(`${ana.id}/a.pdf`, foto("application/pdf"));
    const pesada = await bucket.upload(`${ana.id}/c.webp`, foto("image/webp", 400_000));
    expect(pdf.error).not.toBeNull();
    expect(pesada.error).not.toBeNull();
  });
});
