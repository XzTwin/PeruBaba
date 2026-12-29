// Bloquear a alguien y los topes contra los programas que publican solos.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { crearSupabaseLocal, type SupabaseLocal } from "../../herramientas/supabase-local.mjs";
import {
  decir,
  foto,
  nuevaPersona,
  nuevoCliente,
  preguntar,
  publicarAlgo,
  verConversacion,
  type Cliente,
  type Persona,
} from "./ayudas";

let local: SupabaseLocal;
let visitante: Cliente;
/** Vende. Cada prueba empieza con personas nuevas, para no arrastrar bloqueos. */
let rosa: Persona;
let luis: Persona;

beforeAll(async () => {
  local = await crearSupabaseLocal({ semillas: false });
  visitante = nuevoCliente(local);
});
afterAll(() => local.cerrar());
beforeEach(async () => {
  rosa = await nuevaPersona(local, "Rosa Prueba");
  luis = await nuevaPersona(local, "Luis Prueba");
});

const bloquear = ({ cliente }: Persona, a: Persona) =>
  cliente.from("bloqueos").insert({ bloqueado_id: a.id });

describe("bloquear", () => {
  it("ninguno de los dos le puede escribir al otro, y desbloquear lo deshace", async () => {
    const { id: publicacion } = await publicarAlgo(rosa);
    const { id, codigo } = await preguntar(luis, publicacion);
    await bloquear(rosa, luis).throwOnError();
    for (const persona of [rosa, luis]) {
      expect((await decir(persona, id)).error?.message).toBe("bloqueado");
    }
    expect((await verConversacion(rosa, codigo)).persona_bloqueada).toBe(true);
    await rosa.cliente.from("bloqueos").delete().eq("bloqueado_id", luis.id).throwOnError();
    await decir(luis, id).throwOnError();
  });

  it("tampoco le puede escribir por otra publicación", async () => {
    const { id } = await publicarAlgo(rosa);
    await bloquear(rosa, luis).throwOnError();
    await expect(preguntar(luis, id)).rejects.toThrow("bloqueado");
  });

  it("la otra persona no se entera de quién la bloqueó", async () => {
    const { id: publicacion } = await publicarAlgo(rosa);
    const { codigo } = await preguntar(luis, publicacion);
    await bloquear(rosa, luis).throwOnError();
    expect((await luis.cliente.from("bloqueos").select("*").throwOnError()).data).toEqual([]);
    expect((await verConversacion(luis, codigo)).persona_bloqueada).toBe(false);
    await luis.cliente.from("bloqueos").delete().eq("bloqueado_id", luis.id).throwOnError();
    expect((await rosa.cliente.from("bloqueos").select("*").throwOnError()).data).toHaveLength(1);
  });

  it("nadie bloquea a nombre de otra persona, ni a sí mismo", async () => {
    const { error } = await luis.cliente
      .from("bloqueos")
      .insert({ persona_id: rosa.id, bloqueado_id: luis.id } as never);
    expect(error?.code).toBe("42501");
    expect((await bloquear(luis, luis)).error?.message).toContain("bloqueos_a_otra_persona");
    expect((await visitante.from("bloqueos").select("*")).error?.code).toBe("42501");
  });

  it("lo que quedó sin leer ya no manda un correo", async () => {
    const { id: publicacion } = await publicarAlgo(rosa);
    await preguntar(luis, publicacion);
    const pendientes = () =>
      local.sql("select * from public.correos_pendientes(0) where persona_id = $1", [rosa.id]);
    expect(await pendientes()).toHaveLength(1);
    await bloquear(rosa, luis).throwOnError();
    expect(await pendientes()).toHaveLength(0);
  });
});

describe("topes", () => {
  const llenar = (persona: Persona, cuantas: number, publicada: string) =>
    local.sql(
      `insert into publicaciones (vendedor_id, titulo, precio_centimos, categoria_id, estado, fotos, publicada_en)
       select $1, 'Relleno ' || n, 100, 'hogar', 'nuevo', array[gen_random_uuid() || '_10x10'], $3::timestamptz
       from generate_series(1, $2::int) n`,
      [persona.id, cuantas, publicada],
    );

  it("20 publicaciones al día", async () => {
    const ayer = new Date(Date.now() - 25 * 3600_000).toISOString();
    await llenar(rosa, 19, ayer);
    await publicarAlgo(rosa);
    await llenar(luis, 20, new Date().toISOString()).catch(() => {});
    await expect(publicarAlgo(luis)).rejects.toThrow("tope_por_dia");
  });

  it("50 a la venta a la vez. Lo vendido no cuenta", async () => {
    const antes = new Date(Date.now() - 48 * 3600_000).toISOString();
    await llenar(rosa, 50, antes);
    await expect(publicarAlgo(rosa)).rejects.toThrow("tope_en_venta");
    await local.sql(
      `update publicaciones set situacion = 'vendida'
       where id = (select id from publicaciones where vendedor_id = $1 limit 1)`,
      [rosa.id],
    );
    await publicarAlgo(rosa);
  });

  it("20 fotos de perfil al día", async () => {
    const subir = ({ cliente, id }: Persona) =>
      cliente.storage.from("avatares").upload(`${id}/${crypto.randomUUID()}.webp`, foto("image/webp"), {
        contentType: "image/webp",
      });
    for (let n = 0; n < 20; n++) expect((await subir(luis)).error).toBeNull();
    expect((await subir(luis)).error?.message).toContain("row-level security");
    expect((await subir(rosa)).error).toBeNull();
  });
});
