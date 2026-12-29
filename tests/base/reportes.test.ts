// Reportar y lo que puede hacer un administrador con cada reporte.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { crearSupabaseLocal, type SupabaseLocal } from "../../herramientas/supabase-local.mjs";
import {
  decir,
  nuevaPersona,
  nuevoAdministrador,
  nuevoCliente,
  preguntar,
  publicarAlgo,
  verConversacion,
  type Cliente,
  type Persona,
} from "./ayudas";

let local: SupabaseLocal;
let visitante: Cliente;
let admin: Persona;
/** Vende. Cada prueba empieza con personas nuevas, para no arrastrar suspensiones. */
let rosa: Persona;
let luis: Persona;

beforeAll(async () => {
  local = await crearSupabaseLocal({ semillas: false });
  visitante = nuevoCliente(local);
  admin = await nuevoAdministrador(local);
});
afterAll(() => local.cerrar());
beforeEach(async () => {
  rosa = await nuevaPersona(local, "Rosa Prueba");
  luis = await nuevaPersona(local, "Luis Prueba");
});

const reportar = (
  { cliente }: Persona,
  tipo: string,
  objeto: string,
  motivo = "estafa",
  detalle?: string,
) => cliente.rpc("reportar", { p_tipo: tipo, p_objeto: objeto, p_motivo: motivo, p_detalle: detalle });

const reportes = async () =>
  (await admin.cliente.from("reportes").select("*").order("creado_en", { ascending: false }).throwOnError())
    .data;

const resolver = (reporte: string, medida: string, explicacion?: string, { cliente } = admin) =>
  cliente.rpc("resolver_reporte", { p_reporte: reporte, p_medida: medida, p_explicacion: explicacion });

const codigoDe = async ({ id }: Persona) =>
  (await visitante.from("perfiles").select("codigo").eq("id", id).single().throwOnError()).data.codigo;

const situacionPara = async (cliente: Cliente, id: string) =>
  (await cliente.from("publicaciones").select("situacion").eq("id", id)).data?.[0]?.situacion;

describe("reportar", () => {
  it("una publicación: guarda cómo estaba, aunque después la cambien", async () => {
    const { id } = await publicarAlgo(rosa, "Olla arrocera bamba");
    await reportar(luis, "publicacion", id, "falso", "Dice que es original").throwOnError();
    await rosa.cliente.from("publicaciones").update({ titulo: "Olla arrocera" }).eq("id", id).throwOnError();
    const [reporte] = await reportes();
    expect(reporte).toMatchObject({
      tipo: "publicacion", reportado_id: rosa.id, reporta_id: luis.id, motivo: "falso",
      detalle: "Dice que es original", medida: null,
      copia: { nombre: "Rosa Prueba", titulo: "Olla arrocera bamba", precio_centimos: 6500 },
    });
  });

  it("un chat: solo sus participantes, y copia los últimos 30 mensajes", async () => {
    const { id: publicacion } = await publicarAlgo(rosa);
    const { id } = await preguntar(luis, publicacion, "Mensaje 1");
    await local.sql(
      `select interno.agregar_mensaje($1, case when n % 2 = 0 then $2::uuid else $3::uuid end,
         gen_random_uuid(), 'Mensaje ' || n)
       from generate_series(2, 35) n order by n`,
      [id, rosa.id, luis.id],
    );
    expect((await reportar(admin, "chat", id)).error?.message).toBe("no_disponible");
    await reportar(luis, "chat", id).throwOnError();
    const [{ copia, reportado_id }] = await reportes();
    const { mensajes } = copia as { mensajes: { suyo: boolean; texto: string }[] };
    expect(reportado_id).toBe(rosa.id);
    expect(mensajes).toHaveLength(30);
    expect(mensajes[0]).toMatchObject({ suyo: true, texto: "Mensaje 6" });
    expect(mensajes[29]).toMatchObject({ suyo: false, texto: "Mensaje 35" });
  });

  it("un administrador no lee chats: solo la copia que alguien reportó", async () => {
    const { id: publicacion } = await publicarAlgo(rosa);
    const { id, codigo } = await preguntar(luis, publicacion);
    expect((await admin.cliente.from("mensajes").select("texto").eq("conversacion_id", id)).data).toEqual([]);
    expect((await admin.cliente.from("conversaciones").select("titulo").eq("id", id)).data).toEqual([]);
    expect(await verConversacion(admin, codigo)).toBeUndefined();
  });

  it("dos veces lo mismo mientras nadie lo revisa cuenta como una", async () => {
    await reportar(luis, "persona", rosa.id, "maltrato").throwOnError();
    await reportar(luis, "persona", rosa.id, "estafa").throwOnError();
    const suyos = (await reportes()).filter(({ reportado_id }) => reportado_id === rosa.id);
    expect(suyos).toMatchObject([{ motivo: "maltrato", copia: { nombre: "Rosa Prueba" } }]);
  });

  it("no más de 10 al día", async () => {
    for (let n = 0; n < 10; n++) {
      await reportar(luis, "persona", (await nuevaPersona(local, "Otra Prueba")).id).throwOnError();
    }
    expect((await reportar(luis, "persona", rosa.id)).error?.message).toBe("demasiados_reportes");
  });

  it("no se puede sin cuenta, a uno mismo, algo que no existe ni «otro» sin contarlo", async () => {
    const { id } = await publicarAlgo(rosa);
    expect((await visitante.rpc("reportar", { p_tipo: "persona", p_objeto: rosa.id, p_motivo: "otro" })).error?.code)
      .toBe("42501");
    expect((await reportar(rosa, "persona", rosa.id)).error?.message).toBe("no_disponible");
    expect((await reportar(rosa, "publicacion", id)).error?.message).toBe("no_disponible");
    expect((await reportar(luis, "publicacion", crypto.randomUUID())).error?.message).toBe("no_disponible");
    expect((await reportar(luis, "persona", rosa.id, "otro")).error?.message).toContain("detalle_valido");
    expect((await reportar(luis, "persona", rosa.id, "inventado")).error?.message).toContain("motivo_valido");
  });

  it("solo los administradores leen los reportes: ni quien reporta ni a quien reportan", async () => {
    await reportar(luis, "persona", rosa.id).throwOnError();
    for (const { cliente } of [luis, rosa]) {
      expect((await cliente.from("reportes").select("*").throwOnError()).data).toEqual([]);
    }
    expect((await visitante.from("reportes").select("*")).error?.code).toBe("42501");
  });

  it("quien estafa no borra el reporte cerrando su cuenta", async () => {
    const { id: publicacion } = await publicarAlgo(rosa);
    const { id } = await preguntar(luis, publicacion, "Ya te pagué, ¿y la lámpara?");
    await reportar(luis, "chat", id).throwOnError();
    await rosa.cliente.rpc("borrar_mi_cuenta").throwOnError();
    const [reporte] = await reportes();
    expect(reporte).toMatchObject({
      reportado_id: null,
      copia: { nombre: "Rosa Prueba", mensajes: [{ texto: "Ya te pagué, ¿y la lámpara?" }] },
    });
    expect((await resolver(reporte.id, "suspender", "Estafa")).error?.message).toBe("no_disponible");
    expect((await resolver(reporte.id, "ninguna").throwOnError()).data).toBeNull();
  });
});

describe("resolver un reporte", () => {
  it("nadie más puede, ni nombrarse administrador", async () => {
    await reportar(luis, "persona", rosa.id).throwOnError();
    const [{ id }] = await reportes();
    expect((await resolver(id, "suspender", "Porque sí", luis)).error?.code).toBe("42501");
    expect((await luis.cliente.rpc("deshacer_medida", { p_reporte: id })).error?.code).toBe("42501");
    const nombrarse = luis.cliente.from("administradores" as never);
    expect((await nombrarse.insert({ persona_id: luis.id } as never)).error?.code).toBe("42501");
    expect((await nombrarse.select("*")).error?.code).toBe("42501");
    expect((await luis.cliente.rpc("soy_administrador")).data).toBe(false);
    expect((await admin.cliente.rpc("soy_administrador")).data).toBe(true);
    expect((await visitante.rpc("soy_administrador")).error?.code).toBe("42501");
  });

  it("retirar una publicación: nadie la ve, su dueña lee el motivo y no puede devolverla", async () => {
    const { id } = await publicarAlgo(rosa);
    const beto = await nuevaPersona(local, "Beto Prueba");
    await reportar(luis, "publicacion", id, "prohibido").throwOnError();
    await reportar(beto, "publicacion", id, "falso").throwOnError();
    const [ultimo] = await reportes();
    // Sin decirle por qué, no.
    expect((await resolver(ultimo.id, "retirar")).error?.message).toContain("situacion_valida");
    const { data: perfil } = await resolver(ultimo.id, "retirar", "No se pueden vender medicinas.")
      .throwOnError();
    // Dice qué perfil cambió, para que la app lo muestre al instante.
    expect(perfil).toBe(await codigoDe(rosa));
    // Los dos reportes quedan resueltos.
    expect((await reportes()).slice(0, 2).map(({ medida }) => medida)).toEqual(["retirar", "retirar"]);
    expect((await resolver(ultimo.id, "ninguna")).error?.message).toBe("ya_resuelto");

    expect(await situacionPara(visitante, id)).toBeUndefined();
    const { data } = await rosa.cliente.from("publicaciones").select("situacion, motivo_retiro").eq("id", id);
    expect(data).toEqual([{ situacion: "retirada", motivo_retiro: "No se pueden vender medicinas." }]);
    const devolver = await rosa.cliente
      .from("publicaciones").update({ situacion: "activa" }).eq("id", id).select("id");
    expect(devolver.data).toEqual([]);
    expect((await rosa.cliente.rpc("marcar_vendida", { p_publicacion: id })).error?.message)
      .toBe("no_disponible");
    await rosa.cliente.from("publicaciones").delete().eq("id", id).throwOnError();
  });

  it("nadie retira una publicación desde la app, ni la suya", async () => {
    const { id } = await publicarAlgo(rosa);
    const { error } = await rosa.cliente
      .from("publicaciones").update({ situacion: "retirada" }).eq("id", id);
    expect(error).toBeTruthy();
    expect(await situacionPara(visitante, id)).toBe("activa");
  });

  it("deshacerlo la deja como estaba, también si ya se había vendido", async () => {
    const [enVenta, vendida] = [await publicarAlgo(rosa), await publicarAlgo(rosa)];
    await rosa.cliente.rpc("marcar_vendida", { p_publicacion: vendida.id }).throwOnError();
    for (const [{ id }, antes] of [[enVenta, "activa"], [vendida, "vendida"]] as const) {
      await reportar(luis, "publicacion", id).throwOnError();
      const [reporte] = await reportes();
      await resolver(reporte.id, "retirar", "Parece falso.").throwOnError();
      await admin.cliente.rpc("deshacer_medida", { p_reporte: reporte.id }).throwOnError();
      expect(await situacionPara(visitante, id)).toBe(antes);
      expect((await reportes())[0]).toMatchObject({ medida: "ninguna", explicacion: null });
    }
  });

  it("deshacer un retiro no pone a la venta lo de una cuenta suspendida", async () => {
    const { id } = await publicarAlgo(rosa);
    await reportar(luis, "publicacion", id).throwOnError();
    const [retiro] = await reportes();
    await resolver(retiro.id, "retirar", "Parece falso.").throwOnError();
    await reportar(luis, "persona", rosa.id, "estafa").throwOnError();
    const suspension = (await reportes()).find(({ resuelto_en }) => !resuelto_en)!;
    await resolver(suspension.id, "suspender", "Cobró y no entregó.").throwOnError();
    await admin.cliente.rpc("deshacer_medida", { p_reporte: retiro.id }).throwOnError();
    expect(await situacionPara(visitante, id)).toBeUndefined();
    expect(await situacionPara(rosa.cliente, id)).toBe("pausada");
  });

  it("suspender a una persona: no publica, no escribe, no edita y lo suyo deja de verse", async () => {
    const { id: publicacion } = await publicarAlgo(rosa);
    const { id: conversacion, codigo } = await preguntar(luis, publicacion);
    await reportar(luis, "persona", rosa.id, "estafa").throwOnError();
    await reportar(luis, "publicacion", publicacion, "estafa").throwOnError();
    const [reporte] = await reportes();
    await resolver(reporte.id, "suspender", "Cobró y no entregó.").throwOnError();
    // Se resuelven los dos: el de la persona y el de su publicación.
    expect((await reportes()).slice(0, 2).map(({ medida }) => medida)).toEqual(["suspender", "suspender"]);

    expect(await situacionPara(visitante, publicacion)).toBeUndefined();
    expect((await verConversacion(luis, codigo)).persona_suspendida).toBe(true);
    await expect(publicarAlgo(rosa)).rejects.toThrow("row-level security");
    expect((await decir(rosa, conversacion)).error?.message).toBe("cuenta_suspendida");
    expect((await rosa.cliente.rpc("marcar_vendida", { p_publicacion: publicacion })).error?.message)
      .toBe("cuenta_suspendida");
    const cambios = await Promise.all([
      rosa.cliente.from("publicaciones").update({ situacion: "activa" }).eq("id", publicacion).select("id"),
      rosa.cliente.from("perfiles").update({ nombre: "Otra Rosa" }).eq("id", rosa.id).select("id"),
      rosa.cliente.from("perfiles").update({ suspendido_en: null }).eq("id", rosa.id).select("id"),
    ]);
    expect(cambios.map(({ data }) => data ?? [])).toEqual([[], [], []]);
    // El motivo lo lee ella y nadie más.
    const motivo = ({ cliente }: Persona) =>
      cliente.from("perfiles_privados").select("motivo_suspension").eq("id", rosa.id);
    expect((await motivo(rosa)).data).toEqual([{ motivo_suspension: "Cobró y no entregó." }]);
    expect((await motivo(luis)).data).toEqual([]);

    await admin.cliente.rpc("deshacer_medida", { p_reporte: reporte.id }).throwOnError();
    await decir(rosa, conversacion).throwOnError();
    // Lo suyo vuelve cuando ella quiera.
    expect(await situacionPara(rosa.cliente, publicacion)).toBe("pausada");
  });

  it("una reseña ofensiva se retira y deja de contar", async () => {
    const { id: publicacion } = await publicarAlgo(rosa);
    await preguntar(luis, publicacion);
    await local.sql(
      `insert into resenas (autor_id, sobre_id, autor_vendio, estrellas, texto)
       values ($1, $2, false, 1, 'Es una ladrona')`,
      [luis.id, rosa.id],
    );
    const total = async () =>
      (await visitante.from("perfiles").select("resenas_total").eq("id", rosa.id).single()).data?.resenas_total;
    expect(await total()).toBe(1);
    const { data } = await visitante.from("resenas").select("id").eq("sobre_id", rosa.id);
    await reportar(rosa, "resena", data![0].id, "maltrato").throwOnError();
    const [reporte] = await reportes();
    expect(reporte).toMatchObject({ reportado_id: luis.id, copia: { estrellas: 1, texto: "Es una ladrona" } });
    // La escribió Luis, pero se ve en el perfil de Rosa: es el que cambia.
    const { data: perfil } = await resolver(reporte.id, "retirar", "Insulta a una persona.").throwOnError();
    expect(perfil).toBe(await codigoDe(rosa));
    expect(await total()).toBe(0);
    const deshecho = await admin.cliente.rpc("deshacer_medida", { p_reporte: reporte.id }).throwOnError();
    expect(deshecho.data).toBe(perfil);
    expect(await total()).toBe(1);
  });
});
