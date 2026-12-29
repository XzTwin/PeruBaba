// El Libro de Reclamaciones: lo llena cualquiera y lo lee solo un administrador.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { Database } from "@/lib/supabase/tipos";

import { crearSupabaseLocal, type SupabaseLocal } from "../../herramientas/supabase-local.mjs";
import { nuevaPersona, nuevoAdministrador, nuevoCliente, type Cliente, type Persona } from "./ayudas";

let local: SupabaseLocal;
let visitante: Cliente;
let admin: Persona;
let ana: Persona;

beforeAll(async () => {
  local = await crearSupabaseLocal({ semillas: false });
  visitante = nuevoCliente(local);
  admin = await nuevoAdministrador(local);
  ana = await nuevaPersona(local, "Ana Prueba");
});
afterAll(() => local.cerrar());
beforeEach(() => local.sql("delete from reclamos"));

type Reclamo = Database["public"]["Functions"]["presentar_reclamo"]["Args"];

const presentar = (cambios: Partial<Reclamo> = {}, cliente = visitante) =>
  cliente.rpc("presentar_reclamo", {
    p_id: crypto.randomUUID(),
    p_tipo: "reclamo",
    p_nombre: "Juan Pérez Prueba",
    p_documento_tipo: "dni",
    p_documento: "12345678",
    p_correo: "juan@demo.test",
    p_detalle: "No puedo entrar a mi cuenta desde ayer.",
    ...cambios,
  });

describe("presentar", () => {
  it("no pide cuenta y da un número correlativo, sin saltos", async () => {
    const numeros: number[] = [];
    for (const cliente of [visitante, ana.cliente, visitante]) {
      const { data } = await presentar({}, cliente).throwOnError();
      numeros.push(data[0].numero);
    }
    // Uno que la base rechaza no gasta un número.
    expect((await presentar({ p_documento: "123" })).error?.message).toContain("documento_valido");
    numeros.push((await presentar().throwOnError()).data[0].numero);
    expect(numeros).toEqual([1, 2, 3, 4]);
  });

  it("si internet se corta y se envía otra vez, no sale repetido", async () => {
    const p_id = crypto.randomUUID();
    const primera = await presentar({ p_id }).throwOnError();
    const segunda = await presentar({ p_id }).throwOnError();
    expect(segunda.data).toEqual(primera.data);
    expect(await local.sql("select id from reclamos")).toHaveLength(1);
  });

  it("la fecha para responder cuenta 15 días de lunes a viernes", async () => {
    const [plazos] = await local.sql(
      `select
         interno.sumar_dias_habiles('2026-12-28', 15)::text as lunes,
         interno.sumar_dias_habiles('2027-01-01', 15)::text as viernes,
         interno.sumar_dias_habiles('2027-01-02', 15)::text as sabado,
         interno.sumar_dias_habiles('2027-01-03', 1)::text as domingo`,
    );
    expect(plazos).toEqual({
      lunes: "2027-01-18", viernes: "2027-01-22", sabado: "2027-01-22", domingo: "2027-01-04",
    });
  });

  it("cinco al día por correo", async () => {
    for (let n = 0; n < 5; n++) await presentar({ p_correo: "Juan@demo.test" }).throwOnError();
    expect((await presentar()).error?.message).toBe("demasiados_reclamos");
    await presentar({ p_correo: "otro@demo.test" }).throwOnError();
  });

  it.each([
    ["sin nombre", "nombre_valido", { p_nombre: "" }],
    ["con un DNI incompleto", "documento_valido", { p_documento: "1234567" }],
    ["con un documento inventado", "documento_valido", { p_documento_tipo: "brevete" }],
    ["con un correo mal escrito", "correo_valido", { p_correo: "juan@" }],
    ["sin contar qué pasó", "detalle_valido", { p_detalle: "Mal" }],
    ["por carta y sin dirección", "domicilio_valido", { p_por_carta: true }],
    ["de un tipo inventado", "tipo_valido", { p_tipo: "sugerencia" }],
    ["con un monto imposible", "monto_valido", { p_monto_centimos: -1 }],
  ])("la base rechaza uno %s", async (_, regla, cambios) => {
    expect((await presentar(cambios)).error?.message).toContain(`reclamos_${regla}`);
  });
});

describe("quién lo ve", () => {
  it("solo un administrador, aunque lo haya escrito alguien con cuenta", async () => {
    await presentar({}, ana.cliente).throwOnError();
    expect((await visitante.from("reclamos").select("*")).error?.code).toBe("42501");
    expect((await ana.cliente.from("reclamos").select("*").throwOnError()).data).toEqual([]);
    expect((await admin.cliente.from("reclamos").select("*").throwOnError()).data).toMatchObject([
      { numero: 1, documento: "12345678", respuesta: null },
    ]);
  });

  it("nadie lo escribe, cambia ni borra directo en la tabla", async () => {
    await presentar().throwOnError();
    const intentos = await Promise.all(
      [visitante, ana.cliente, admin.cliente].flatMap((cliente) => [
        cliente.from("reclamos").insert({ tipo: "queja" } as never),
        cliente.from("reclamos").update({ respuesta_enviada_en: "2027-01-01" }).eq("numero", 1),
        cliente.from("reclamos").delete().eq("numero", 1),
      ]),
    );
    expect(intentos.map(({ error }) => error?.code)).toEqual(Array(9).fill("42501"));
  });

  it("lo responde un administrador, una sola vez", async () => {
    await presentar().throwOnError();
    const [{ id }] = (await admin.cliente.from("reclamos").select("id").throwOnError()).data;
    const responder = ({ cliente }: { cliente: Cliente }, p_respuesta: string) =>
      cliente.rpc("responder_reclamo", { p_reclamo: id, p_respuesta });
    for (const cliente of [visitante, ana.cliente]) {
      expect((await responder({ cliente }, "Ya está resuelto.")).error?.code).toBe("42501");
    }
    expect((await responder(admin, "Ok")).error?.message).toContain("respuesta_valida");
    await responder(admin, "Ya puedes entrar. Era un problema nuestro.").throwOnError();
    expect((await responder(admin, "Otra respuesta distinta.")).error?.message).toBe("ya_resuelto");
    const { data } = await admin.cliente.from("reclamos").select("respuesta, respondido_por").throwOnError();
    expect(data).toEqual([
      { respuesta: "Ya puedes entrar. Era un problema nuestro.", respondido_por: admin.id },
    ]);
  });
});
