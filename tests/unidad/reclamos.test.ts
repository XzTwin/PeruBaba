// La hoja del Libro de Reclamaciones y los correos que salen de ella.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { enviarCorreosDeReclamos } from "@/lib/avisos/reclamos";
import { leerHoja, numerar, type HojaDeReclamo } from "@/lib/reclamos";

type Fila = HojaDeReclamo & { id: string };

const hoja: Fila = {
  id: "r1", anio: 2026, numero: 12, tipo: "reclamo", nombre: "Gladys Huerta", documento_tipo: "dni",
  documento: "12345678", correo: "gladys@demo.test", telefono: null, domicilio: null, apoderado: null,
  bien: "servicio", monto_centimos: null, descripcion: null, detalle: "No aparece\nal buscar.", pedido: null,
  por_carta: false, creado_en: "2026-12-28T15:42:00Z", responder_hasta: "2027-01-18", respuesta: null,
  respondido_en: null,
};
const respondida: Fila = { ...hoja, id: "r2", respuesta: "Ya está <listo>.", respondido_en: "2026-12-29T15:00:00Z" };

const base = vi.hoisted(() => ({ nuevos: [] as unknown[], respondidos: [] as unknown[], anotar: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/servicio", () => ({
  crearClienteDeServicio: () => ({
    from: () => ({
      select: () => ({
        is: (columna: string) => ({
          gt: () => ({
            limit: () => ({
              throwOnError: async () => ({
                data: columna === "copia_enviada_en" ? base.nuevos : base.respondidos,
              }),
            }),
          }),
        }),
      }),
      update: (cambios: object) => ({
        eq: (_: string, id: string) => ({ throwOnError: async () => base.anotar(id, Object.keys(cambios)) }),
      }),
    }),
  }),
}));

describe("la hoja", () => {
  it("numera como el libro de papel", () => expect(numerar(hoja)).toBe("000012-2026"));

  it("solo muestra lo que se llenó", () => {
    const partes = Object.fromEntries(leerHoja(hoja).map(({ titulo, datos }) => [titulo, datos]));
    expect(partes["1. Quién reclama"]).toEqual([
      ["Nombre", "Gladys Huerta"], ["DNI", "12345678"], ["Correo", "gladys@demo.test"],
    ]);
    expect(partes["2. Sobre qué"]).toEqual([["Servicio", "La app PeruBaba"]]);
    expect(partes["4. Respuesta del proveedor"]).toEqual([["Se responde hasta el", "18 de enero de 2027"]]);
  });

  it("cuando se responde, lleva la respuesta y su fecha", () => {
    expect(leerHoja(respondida).at(-1)!.datos).toEqual([
      ["Fecha", "29 de diciembre de 2026"], ["Respuesta", "Ya está <listo>."],
    ]);
  });
});

describe("sus correos", () => {
  const pedir = vi.fn<typeof fetch>();
  const enviados = () => pedir.mock.calls.map(([, opciones]) => JSON.parse(String(opciones!.body)));

  beforeEach(() => {
    base.nuevos = [hoja];
    base.respondidos = [respondida];
    base.anotar.mockReset();
    pedir.mockReset().mockImplementation(async () => new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", pedir);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const claves = { SUPABASE_SECRET_KEY: "s", CRON_SECRET: "r", RESEND_API_KEY: "c", CORREO_REMITENTE: "a@demo.test" };
    for (const [nombre, valor] of Object.entries(claves)) vi.stubEnv(nombre, valor);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("la copia lleva toda la hoja; la respuesta, lo que se contestó", async () => {
    expect(await enviarCorreosDeReclamos()).toBe(2);
    const [copia, respuesta] = enviados();
    expect(copia).toMatchObject({ to: "gladys@demo.test", subject: "Recibimos tu reclamo N.° 000012-2026" });
    expect(copia.text).toContain("DNI: 12345678");
    expect(copia.html).toContain("No aparece<br>al buscar.");
    expect(respuesta.subject).toBe("Respuesta a tu reclamo N.° 000012-2026");
    expect(respuesta.html).toContain("Ya está &#60;listo&#62;.");
    expect(respuesta.text).not.toContain("12345678");
    expect(base.anotar.mock.calls).toEqual([["r1", ["copia_enviada_en"]], ["r2", ["respuesta_enviada_en"]]]);
  });

  it("si uno falla, sale el otro y ese se intenta en la próxima vuelta", async () => {
    pedir.mockResolvedValueOnce(new Response(null, { status: 500 }));
    expect(await enviarCorreosDeReclamos()).toBe(1);
    expect(base.anotar.mock.calls).toEqual([["r2", ["respuesta_enviada_en"]]]);
  });

  it("si se pasó del límite, deja de insistir", async () => {
    pedir.mockResolvedValue(new Response(null, { status: 429 }));
    expect(await enviarCorreosDeReclamos()).toBe(0);
    expect(pedir).toHaveBeenCalledTimes(1);
  });

  it("sin servicio de correo no se pierde nada: queda por enviar", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    expect(await enviarCorreosDeReclamos()).toBe(0);
    expect(base.anotar).not.toHaveBeenCalled();
  });
});
