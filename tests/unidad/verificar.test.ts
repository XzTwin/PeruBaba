// La única puerta al sello Verificado.
import { createHash } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { hayVerificacion, resolverVerificacion } from "@/lib/verificar";

const avisarA = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: (tarea: () => unknown) => tarea() }));
vi.mock("@/lib/avisos/avisar", () => ({ avisarA }));

const persona = { id: "p1", codigo: "ana23456", nombre: "Ana Flores" };
const rpc = vi.fn();
const borrar = vi.fn();
const cliente = (pedido: { persona: typeof persona } | null = { persona }) =>
  ({
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: () => ({ throwOnError: async () => ({ data: pedido }) }) }),
      }),
    }),
    rpc,
    storage: { from: (almacen: string) => ({ remove: async (rutas: string[]) => borrar(almacen, rutas) }) },
  }) as unknown as SupabaseClient;

beforeEach(() => {
  vi.stubEnv("DNI_SECRETO", "una-clave-de-prueba-de-32-letras-o-mas");
  rpc.mockReset().mockResolvedValue({ data: "p1/foto.jpg", error: null });
  borrar.mockReset().mockReturnValue({ error: null });
  avisarA.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

const huella = async (dni: string) => {
  rpc.mockClear();
  await resolverVerificacion(cliente(), "v1", { dni });
  return rpc.mock.calls[0][1].p_huella as string;
};

it("la marca reconoce el mismo DNI y no permite conocer el número", async () => {
  const una = await huella("12345678");
  expect(una).toMatch(/^[0-9a-f]{64}$/);
  expect(await huella("12345678")).toBe(una);
  expect(await huella("12345679")).not.toBe(una);
  // Un cálculo sin clave se adivina probando los cien millones de números.
  for (const texto of ["12345678", "dni:12345678"]) {
    expect(una).not.toBe(createHash("sha256").update(texto).digest("hex"));
  }
  vi.stubEnv("DNI_SECRETO", "otra-clave-distinta-de-32-letras-o-mas");
  expect(await huella("12345678")).not.toBe(una);
});

it("pase o no pase, borra la foto y le escribe a la persona", async () => {
  expect(await resolverVerificacion(cliente(), "v1", { rechazo: "ilegible" })).toEqual({ persona });
  expect(rpc).toHaveBeenCalledWith("resolver_verificacion", { p_verificacion: "v1", p_motivo: "ilegible" });
  expect(borrar).toHaveBeenCalledWith("documentos", ["p1/foto.jpg"]);
  expect(avisarA).toHaveBeenCalledWith("p1", "verificacion-v1", expect.any(Function));
  const nota = avisarA.mock.calls[0][2]("Ana");
  expect(nota.asunto).toBe("No pudimos verificar tu identidad");
  expect(JSON.stringify(nota)).toContain("Borramos la foto");
});

it("si la base no lo acepta, la foto se queda para el que sigue", async () => {
  rpc.mockResolvedValue({ data: null, error: { message: "dni_repetido" } });
  expect(await resolverVerificacion(cliente(), "v1", { dni: "12345678" })).toEqual({
    error: { message: "dni_repetido" },
  });
  expect(borrar).not.toHaveBeenCalled();
  expect(avisarA).not.toHaveBeenCalled();
});

it("si se arrepintió mientras la miraban, no hay nada que hacer", async () => {
  expect(await resolverVerificacion(cliente(null), "v1", { dni: "12345678" })).toEqual({
    error: { message: "ya_resuelto" },
  });
  expect(rpc).not.toHaveBeenCalled();
});

it.each(["", "corta"])("sin una clave larga, la app no ofrece verificarse: «%s»", (clave) => {
  vi.stubEnv("DNI_SECRETO", clave);
  expect(hayVerificacion()).toBe(false);
});
