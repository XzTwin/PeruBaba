// Qué hace el servidor cuando un aviso o un correo falla.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { avisarEnElCelular, enviarCorreos } from "@/lib/avisos/avisar";

import { crearClavesDeAvisos } from "../../herramientas/claves-avisos.mjs";

const base = vi.hoisted(() => ({ rpc: vi.fn(), borrarEquipo: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/servicio", () => ({
  crearClienteDeServicio: () => ({
    rpc: (nombre: string, datos: unknown) => ({
      throwOnError: async () => ({ data: base.rpc(nombre, datos) }),
    }),
    from: () => ({
      delete: () => ({ eq: async (_: string, endpoint: string) => base.borrarEquipo(endpoint) }),
    }),
  }),
}));

const pedir = vi.fn<typeof fetch>();
const responder = (status: number) => new Response(null, { status });

beforeEach(() => {
  base.rpc.mockReset();
  base.borrarEquipo.mockReset();
  pedir.mockReset();
  vi.stubGlobal("fetch", pedir);
  vi.spyOn(console, "error").mockImplementation(() => {});
  const claves = {
    ...crearClavesDeAvisos(),
    SUPABASE_SECRET_KEY: "secreta",
    CRON_SECRET: "reloj",
    RESEND_API_KEY: "clave",
    CORREO_REMITENTE: "PeruBaba <avisos@demo.test>",
  };
  for (const [nombre, valor] of Object.entries(claves)) vi.stubEnv(nombre, valor);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("correos de mensajes sin leer", () => {
  const fila = (persona: string, primero = 1) => ({
    persona_id: persona, correo: `${persona}@demo.test`, nombre: "Rosa", conversacion_id: `id-${persona}`,
    conversacion: `chat-${persona}`, de: "Luis", titulo: "Lámpara", primero, texto: "Hola", sin_leer: 1,
  });
  const enviar = (...filas: ReturnType<typeof fila>[]) => {
    base.rpc.mockImplementation((nombre) => (nombre === "correos_pendientes" ? filas : null));
    return enviarCorreos();
  };
  const anotados = () =>
    base.rpc.mock.calls.flatMap(([nombre, datos]) => (nombre === "anotar_correo" ? [datos.p_persona] : []));
  const intentos = () =>
    pedir.mock.calls.map(([, opciones]) => new Headers(opciones!.headers).get("idempotency-key"));

  it("si ya leyó y le escriben de nuevo, sale otro correo", async () => {
    pedir.mockImplementation(async () => responder(200));
    await enviar(fila("rosa", 1));
    await enviar(fila("rosa", 1));
    await enviar(fila("rosa", 2));
    const [primero, repetido, nuevo] = intentos();
    expect(repetido).toBe(primero);
    expect(nuevo).not.toBe(primero);
  });

  it("si uno falla, salen los demás y ese se intenta en la próxima vuelta", async () => {
    pedir.mockResolvedValueOnce(responder(500)).mockRejectedValueOnce(new Error("sin red"));
    pedir.mockResolvedValue(responder(200));
    expect(await enviar(fila("ana"), fila("luis"), fila("rosa"))).toBe(1);
    expect(anotados()).toEqual(["rosa"]);
  });

  it.each([
    ["se pasó del límite", 429, 1],
    ["el servicio está caído", 503, 3],
  ])("si %s, deja de insistir", async (_, estado, veces) => {
    pedir.mockImplementation(async () => responder(estado));
    expect(await enviar(...["ana", "luis", "rosa", "jose", "carla"].map((quien) => fila(quien)))).toBe(0);
    expect(pedir).toHaveBeenCalledTimes(veces);
    expect(anotados()).toEqual([]);
  });

  it("un correo rechazado no se repite", async () => {
    pedir.mockResolvedValue(responder(422));
    expect(await enviar(fila("ana"))).toBe(0);
    expect(anotados()).toEqual(["ana"]);
  });
});

describe("avisos en el celular", () => {
  const avisar = async (...endpoints: string[]) => {
    vi.useFakeTimers();
    const { AVISOS_CLAVE_PUBLICA: clave } = crearClavesDeAvisos();
    base.rpc.mockReturnValue(
      endpoints.map((endpoint) => ({
        endpoint, clave, secreto: "A".repeat(22), conversacion: "chat", de: "Luis", titulo: "Lámpara", texto: "Hola",
      })),
    );
    const aviso = avisarEnElCelular("mensaje");
    await vi.advanceTimersByTimeAsync(3_000);
    await aviso;
  };

  it("la falla de un equipo no corta el aviso a los demás", async () => {
    pedir.mockRejectedValueOnce(new Error("sin red"));
    pedir.mockResolvedValueOnce(responder(410)).mockResolvedValueOnce(responder(201));
    const equipos = ["laptop", "viejo", "celular"].map((uno) => `https://fcm.googleapis.com/${uno}`);
    await avisar(...equipos);
    expect(pedir.mock.calls.map(([direccion]) => direccion)).toEqual(equipos);
    // El que ya no existe se olvida. El que no contestó, no.
    expect(base.borrarEquipo.mock.calls).toEqual([["https://fcm.googleapis.com/viejo"]]);
  });

  it("no llama a una dirección que no es de un servicio de avisos", async () => {
    await avisar("https://otra-web.example/robar");
    expect(pedir).not.toHaveBeenCalled();
    expect(base.borrarEquipo).toHaveBeenCalledWith("https://otra-web.example/robar");
  });
});
