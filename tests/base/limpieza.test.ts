// Lo que la app hace sola una vez al día: borrar lo que ya no hace falta y avisar lo que espera.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { rutasDeFoto } from "@/lib/fotos";
import { borrarArchivosSueltos, borrarCopiasDeReportes, recordarPendientes } from "@/lib/limpieza";

import { crearSupabaseLocal, type SupabaseLocal } from "../../herramientas/supabase-local.mjs";
import {
  foto,
  nombreDeFoto,
  nuevaPersona,
  nuevoAdministrador,
  nuevoCliente,
  publicarAlgo,
  type Persona,
} from "./ayudas";

const servicio = vi.hoisted(() => ({ cliente: null as unknown }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/entorno", () => ({ SUPABASE_URL: "", SUPABASE_CLAVE_PUBLICA: "" }));
vi.mock("@/lib/supabase/servicio", () => ({ crearClienteDeServicio: () => servicio.cliente }));

let local: SupabaseLocal;
let ana: Persona;
let beto: Persona;

beforeAll(async () => {
  local = await crearSupabaseLocal({ semillas: false });
  servicio.cliente = nuevoCliente(local, local.claveSecreta);
  await nuevoAdministrador(local, "Marina Prueba");
});
afterAll(() => local.cerrar());
beforeEach(async () => {
  ana = await nuevaPersona(local, "Ana Prueba");
  beto = await nuevaPersona(local, "Beto Prueba");
});

it("borra los archivos que ya no son de nada, y ni uno más", async () => {
  const subir = async (nombre: string) => {
    for (const ruta of Object.values(rutasDeFoto(ana.id, nombre))) {
      const { error } = await ana.cliente.storage.from("publicaciones").upload(ruta, foto());
      if (error) throw error;
    }
    return nombre;
  };
  const [usada, abandonada] = [await subir(nombreDeFoto()), await subir(nombreDeFoto())];
  await ana.cliente
    .from("publicaciones")
    .insert({ titulo: "Olla arrocera", precio_centimos: 100, categoria_id: "hogar", estado: "nuevo", fotos: [usada] })
    .throwOnError();
  expect(await borrarArchivosSueltos()).toBe(0);

  await local.sql("update storage.objects set created_at = now() - interval '32 days'");
  expect(await borrarArchivosSueltos()).toBe(2);
  const quedan = await local.sql("select name from storage.objects order by name");
  expect(quedan.map(({ name }) => name)).toEqual(Object.values(rutasDeFoto(ana.id, usada)).sort());
  const bajar = (nombre: string) =>
    ana.cliente.storage.from("publicaciones").download(rutasDeFoto(ana.id, nombre).grande);
  expect((await bajar(usada)).data?.size).toBeGreaterThan(0);
  expect((await bajar(abandonada)).data).toBeNull();
  expect(await borrarArchivosSueltos()).toBe(0);
});

it("borra la copia de un reporte a los 30 días de resolverlo", async () => {
  const reportar = async () => {
    const { id } = await publicarAlgo(ana);
    await beto.cliente
      .rpc("reportar", { p_tipo: "publicacion", p_objeto: id, p_motivo: "falso" })
      .throwOnError();
    return id;
  };
  const [viejo, reciente, pendiente] = [await reportar(), await reportar(), await reportar()];
  for (const [objeto, dias] of [[viejo, 31], [reciente, 29]]) {
    await local.sql(
      `update reportes set medida = 'ninguna', resuelto_en = now() - make_interval(days => $2)
       where objeto_id = $1`,
      [objeto, dias],
    );
  }
  expect(await borrarCopiasDeReportes()).toBe(1);
  const conCopia = await local.sql("select objeto_id from reportes where copia is not null");
  expect(conCopia.map(({ objeto_id }) => objeto_id).sort()).toEqual([reciente, pendiente].sort());
  expect(await borrarCopiasDeReportes()).toBe(0);
});

describe("el correo de cada día a los administradores", () => {
  const pedir = vi.fn<typeof fetch>();
  const enviados = () => pedir.mock.calls.map(([, opciones]) => JSON.parse(String(opciones!.body)));

  beforeEach(async () => {
    await local.sql("delete from reclamos");
    await local.sql("delete from reportes");
    pedir.mockReset().mockImplementation(async () => new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", pedir);
    const claves = { SUPABASE_SECRET_KEY: "s", CRON_SECRET: "r", RESEND_API_KEY: "c", CORREO_REMITENTE: "a@demo.test" };
    for (const [nombre, valor] of Object.entries(claves)) vi.stubEnv(nombre, valor);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const reclamar = () =>
    ana.cliente
      .rpc("presentar_reclamo", {
        p_id: crypto.randomUUID(), p_tipo: "queja", p_nombre: "Juan Pérez", p_documento_tipo: "dni",
        p_documento: "12345678", p_correo: "juan@demo.test", p_detalle: "Nadie me contestó en una semana.",
      })
      .throwOnError();

  it("si nada los espera, no llega", async () => {
    expect(await recordarPendientes()).toBe(0);
    expect(pedir).not.toHaveBeenCalled();
  });

  it("dice cuánto hay y hasta cuándo se responde el primer reclamo", async () => {
    await beto.cliente
      .rpc("reportar", { p_tipo: "persona", p_objeto: ana.id, p_motivo: "estafa" })
      .throwOnError();
    await reclamar();
    await reclamar();
    await local.sql("update reclamos set responder_hasta = '2126-01-18' where numero = 1");
    await local.sql("update reclamos set responder_hasta = '2126-01-20' where numero = 2");
    expect(await recordarPendientes()).toBe(3);
    const [correo, ...otros] = enviados();
    // Solo a Marina: ni a Ana ni a Beto.
    expect(otros).toEqual([]);
    expect(correo.subject).toBe("Hay 3 cosas por revisar");
    expect(correo.text).toContain(
      "Hola, Marina. Esto te espera:\n\n1 reporte\n2 reclamos\nEl primero se responde hasta el 18 de enero de 2126.",
    );

    await local.sql("update reclamos set responder_hasta = '2020-01-20' where numero = 1");
    await recordarPendientes();
    expect(enviados().at(-1).text).toContain("El primero ya venció el 20 de enero de 2020.");
  });
});
