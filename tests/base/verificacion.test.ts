// El sello Verificado: la foto del DNI es privada, la ve solo un administrador y se borra al
// revisarla. Y borrar la cuenta, que se lleva todo.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { rutasDeFoto } from "@/lib/fotos";

import { crearSupabaseLocal, type SupabaseLocal } from "../../herramientas/supabase-local.mjs";
import {
  foto,
  nombreDeFoto,
  nuevaPersona,
  nuevoAdministrador,
  nuevoCliente,
  preguntar,
  publicarAlgo,
  type Cliente,
  type Persona,
} from "./ayudas";

let local: SupabaseLocal;
let visitante: Cliente;
let admin: Persona;
let ana: Persona;
let beto: Persona;

beforeAll(async () => {
  local = await crearSupabaseLocal({ semillas: false });
  visitante = nuevoCliente(local);
  admin = await nuevoAdministrador(local);
});
afterAll(() => local.cerrar());
beforeEach(async () => {
  ana = await nuevaPersona(local, "Ana Prueba");
  beto = await nuevaPersona(local, "Beto Prueba");
});

let cuenta = 0;
/** Como la que calcula el servidor: 64 letras y números que no dicen nada del DNI. */
const huella = (n = ++cuenta) => n.toString(16).padStart(64, "0");

async function subirDni({ cliente, id }: Persona, ruta = `${id}/${crypto.randomUUID()}.jpg`) {
  const { error } = await cliente.storage
    .from("documentos")
    .upload(ruta, foto("image/jpeg"), { contentType: "image/jpeg" });
  return { ruta, error };
}

/** Manda su DNI y pide el sello. Devuelve la foto y el pedido. */
async function pedir(persona: Persona) {
  const { ruta } = await subirDni(persona);
  await persona.cliente.rpc("pedir_verificacion", { p_foto: ruta }).throwOnError();
  const { data } = await persona.cliente
    .from("verificaciones").select("id").eq("situacion", "pendiente").single().throwOnError();
  return { ruta, id: data.id };
}

const resolver = ({ cliente }: Persona, id: string, con: { p_huella?: string; p_motivo?: string }) =>
  cliente.rpc("resolver_verificacion", { p_verificacion: id, ...con });

const verificado = async ({ id }: Persona) =>
  !!(await visitante.from("perfiles").select("verificado_en").eq("id", id).single()).data?.verificado_en;

describe("la foto del DNI", () => {
  it("la abre un administrador con un enlace que vence, y nadie más", async () => {
    const { ruta } = await pedir(ana);
    const enlace = ({ storage }: Cliente) => storage.from("documentos").createSignedUrl(ruta, 60);
    expect((await enlace(visitante)).data).toBeNull();
    expect((await enlace(beto.cliente)).data).toBeNull();
    const { data } = await enlace(admin.cliente);
    expect((await local.atender(new Request(data!.signedUrl))).status).toBe(200);
    // No hay enlace público, ni con la dirección exacta.
    const { publicUrl } = visitante.storage.from("documentos").getPublicUrl(ruta).data;
    expect((await local.atender(new Request(publicUrl))).status).toBe(400);
    expect((await visitante.storage.from("documentos").list(ana.id)).data).toEqual([]);
    expect((await beto.cliente.storage.from("documentos").list(ana.id)).data).toEqual([]);
  });

  it("va solo a la carpeta propia, y solo si es una foto JPEG", async () => {
    expect((await subirDni(beto, `${ana.id}/${crypto.randomUUID()}.jpg`)).error?.message)
      .toContain("row-level security");
    const { error } = await ana.cliente.storage
      .from("documentos")
      .upload(`${ana.id}/dni.pdf`, foto("application/pdf"), { contentType: "application/pdf" });
    expect(error?.message).toContain("not supported");
  });

  it("nadie pide el sello con la foto de otra persona, ni con una que no subió", async () => {
    const { ruta } = await subirDni(ana);
    for (const p_foto of [ruta, `${beto.id}/no-existe.jpg`]) {
      expect((await beto.cliente.rpc("pedir_verificacion", { p_foto })).error?.message).toBe("no_disponible");
    }
    expect((await visitante.rpc("pedir_verificacion", { p_foto: ruta })).error?.code).toBe("42501");
  });
});

describe("el sello", () => {
  it("lo da un administrador: queda el resultado y la fecha, sin la foto", async () => {
    const { id, ruta } = await pedir(ana);
    expect((await resolver(ana, id, { p_huella: huella() })).error?.code).toBe("42501");
    expect(await verificado(ana)).toBe(false);

    const { data: borrar } = await resolver(admin, id, { p_huella: huella() }).throwOnError();
    expect(borrar).toBe(ruta);
    expect((await admin.cliente.storage.from("documentos").remove([ruta])).data).toHaveLength(1);
    expect(await verificado(ana)).toBe(true);
    const { data } = await ana.cliente.from("verificaciones").select("situacion, foto_path, revisada_en");
    expect(data).toEqual([{ situacion: "aprobada", foto_path: null, revisada_en: expect.any(String) }]);
    expect((await resolver(admin, id, { p_huella: huella() })).error?.message).toBe("ya_resuelto");
  });

  it("nadie se lo pone solo, ni lee las verificaciones de otros ni la huella", async () => {
    await pedir(ana);
    const { cliente } = ana;
    const intentos = await Promise.all([
      cliente.from("perfiles").update({ verificado_en: new Date().toISOString() }).eq("id", ana.id),
      cliente.from("verificaciones").insert({ persona_id: ana.id, situacion: "aprobada" } as never),
      cliente.from("verificaciones").update({ situacion: "aprobada" } as never).eq("persona_id", ana.id),
      cliente.from("verificaciones").select("huella" as "id"),
      admin.cliente.from("verificaciones").select("huella" as "id"),
      visitante.from("verificaciones").select("id"),
    ]);
    expect(intentos.map(({ error }) => error?.code)).toEqual(Array(6).fill("42501"));
    expect((await beto.cliente.from("verificaciones").select("id").throwOnError()).data).toEqual([]);
  });

  it("si no pasa, le dice por qué y puede intentar otra vez", async () => {
    const { id } = await pedir(ana);
    await resolver(admin, id, { p_motivo: "ilegible" }).throwOnError();
    expect(await verificado(ana)).toBe(false);
    const { data } = await ana.cliente.from("verificaciones").select("situacion, motivo, foto_path");
    expect(data).toEqual([{ situacion: "rechazada", motivo: "ilegible", foto_path: null }]);
    await pedir(ana);
  });

  it("se aprueba con la huella o se rechaza con un motivo, nunca sin nada ni con los dos", async () => {
    const { id } = await pedir(ana);
    for (const con of [{}, { p_huella: huella(), p_motivo: "ilegible" }, { p_huella: "12345678" }]) {
      expect((await resolver(admin, id, con)).error?.message).toContain("situacion_valida");
    }
    expect((await resolver(admin, id, { p_motivo: "porque sí" })).error?.message).toContain("motivo_valido");
    expect(await verificado(ana)).toBe(false);
  });

  it("un pedido a la vez, y cinco al mes como máximo", async () => {
    const { ruta } = await pedir(ana);
    expect((await ana.cliente.rpc("pedir_verificacion", { p_foto: ruta })).error?.code).toBe("23505");
    await ana.cliente.rpc("cancelar_verificacion").throwOnError();
    expect((await ana.cliente.from("verificaciones").select("id")).data).toEqual([]);
    await local.sql(
      `insert into verificaciones (persona_id, situacion, motivo, revisada_en)
       select $1, 'rechazada', 'ilegible', now() from generate_series(1, 5)`,
      [ana.id],
    );
    expect((await ana.cliente.rpc("pedir_verificacion", { p_foto: ruta })).error?.message)
      .toBe("demasiadas_verificaciones");
  });

  it("el mismo DNI no verifica dos cuentas", async () => {
    const suya = huella();
    await resolver(admin, (await pedir(ana)).id, { p_huella: suya }).throwOnError();
    const { id } = await pedir(beto);
    expect((await resolver(admin, id, { p_huella: suya })).error?.message).toBe("dni_repetido");
    await resolver(admin, id, { p_motivo: "repetido" }).throwOnError();
    // Si cierra la primera, sí puede verificar otra.
    await ana.cliente.rpc("borrar_mi_cuenta").throwOnError();
    await resolver(admin, (await pedir(beto)).id, { p_huella: suya }).throwOnError();
    expect(await verificado(beto)).toBe(true);
  });

  it("quien fue suspendido no vuelve a verificarse con otra cuenta", async () => {
    const suya = huella();
    await resolver(admin, (await pedir(ana)).id, { p_huella: suya }).throwOnError();
    await local.sql("update perfiles set suspendido_en = now() where id = $1", [ana.id]);
    await ana.cliente.rpc("borrar_mi_cuenta").throwOnError();
    const { id } = await pedir(beto);
    expect((await resolver(admin, id, { p_huella: suya })).error?.message).toBe("dni_repetido");
  });

  it("mientras lo revisan y con el sello, el nombre no cambia. El distrito sí", async () => {
    const cambiar = (cambios: { nombre?: string; distrito_id?: string }) =>
      ana.cliente.from("perfiles").update(cambios).eq("id", ana.id);
    await cambiar({ nombre: "Ana María Prueba" }).throwOnError();
    const { id } = await pedir(ana);
    expect((await cambiar({ nombre: "Otra Persona" })).error?.message).toBe("nombre_en_revision");
    await cambiar({ nombre: "Ana María Prueba", distrito_id: "150101" }).throwOnError();
    await resolver(admin, id, { p_huella: huella() }).throwOnError();
    expect((await cambiar({ nombre: "Otra Persona" })).error?.message).toBe("nombre_verificado");
    await cambiar({ distrito_id: "150102" }).throwOnError();
  });
});

describe("borrar la cuenta", () => {
  it("se lleva perfil, publicaciones y chats, también para la otra persona", async () => {
    const { id } = await publicarAlgo(ana);
    await preguntar(beto, id);
    await pedir(ana);
    expect((await visitante.rpc("borrar_mi_cuenta")).error?.code).toBe("42501");
    await ana.cliente.rpc("borrar_mi_cuenta").throwOnError();
    const [quedan] = await local.sql(
      `select
         (select count(*)::int from auth.users where id = $1) as cuentas,
         (select count(*)::int from perfiles where id = $1) as perfiles,
         (select count(*)::int from publicaciones where vendedor_id = $1) as publicaciones,
         (select count(*)::int from mensajes m join conversaciones c on c.id = m.conversacion_id
           where $1 in (c.vendedor_id, c.comprador_id)) as mensajes,
         (select count(*)::int from verificaciones where persona_id = $1) as verificaciones`,
      [ana.id],
    );
    expect(quedan).toEqual({ cuentas: 0, perfiles: 0, publicaciones: 0, mensajes: 0, verificaciones: 0 });
    expect((await beto.cliente.rpc("mis_conversaciones").throwOnError()).data).toEqual([]);
    expect((await visitante.from("perfiles").select("id").eq("id", beto.id)).data).toHaveLength(1);
  });
});

describe("archivos sueltos", () => {
  const subir = async ({ cliente }: Persona, almacen: string, ruta: string, tipo = "image/jpeg") => {
    await cliente.storage.from(almacen).upload(ruta, foto(tipo), { contentType: tipo });
    return ruta;
  };
  const envejecer = (dias: number) =>
    local.sql(`update storage.objects set created_at = now() - make_interval(days => $1)`, [dias]);
  const sueltos = async ({ id }: Persona) =>
    (
      await local.sql<{ ruta: string }>(
        "select ruta from public.archivos_sueltos() where starts_with(ruta, $1::text) order by ruta",
        [id],
      )
    ).map(({ ruta }) => ruta);

  it("solo lo que ya no es de nada, y nunca lo que alguien puede estar escribiendo", async () => {
    const [usada, borrador] = [nombreDeFoto(), nombreDeFoto()];
    for (const nombre of [usada, borrador]) {
      for (const ruta of Object.values(rutasDeFoto(ana.id, nombre))) await subir(ana, "publicaciones", ruta);
    }
    await ana.cliente
      .from("publicaciones")
      .insert({ titulo: "Lámpara de mesa", precio_centimos: 100, categoria_id: "hogar", estado: "nuevo", fotos: [usada] })
      .throwOnError();
    const subirPerfil = () => subir(ana, "avatares", `${ana.id}/${crypto.randomUUID()}.webp`, "image/webp");
    const [perfil, anterior] = [await subirPerfil(), await subirPerfil()];
    await ana.cliente.from("perfiles").update({ foto_path: perfil }).eq("id", ana.id).throwOnError();
    const { ruta: dni } = await pedir(ana);

    expect(await sueltos(ana)).toEqual([]);
    await envejecer(20);
    expect(await sueltos(ana)).toEqual([anterior]);
    await envejecer(32);
    expect((await sueltos(ana)).sort()).toEqual(
      [anterior, ...Object.values(rutasDeFoto(ana.id, borrador))].sort(),
    );

    // Borró su cuenta y algo quedó: todo sobra.
    await ana.cliente.rpc("borrar_mi_cuenta").throwOnError();
    const quedan = await sueltos(ana);
    expect(quedan).toHaveLength(7);
    expect(quedan).toContain(dni);
  });

  it("solo los ve el servidor, igual que los correos de los administradores", async () => {
    for (const { cliente } of [ana, admin, { cliente: visitante }]) {
      expect((await cliente.rpc("archivos_sueltos")).error?.code).toBe("42501");
      expect((await cliente.rpc("correos_para_avisar")).error?.code).toBe("42501");
    }
    expect(await local.sql("select nombre from public.correos_para_avisar()"))
      .toEqual([{ nombre: "Admin Prueba" }]);
  });
});
