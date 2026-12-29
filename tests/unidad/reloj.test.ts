// Lo que el reloj de Supabase llama cada tanto.
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { atenderReloj } from "@/lib/reloj";

vi.mock("server-only", () => ({}));

const pedido = (authorization?: string) =>
  new Request("http://localhost/api/avisos", { method: "POST", headers: authorization ? { authorization } : {} });

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", "clave-del-reloj");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it.each([undefined, "Bearer otra-clave", "Bearer undefined", "Bearer clave-del-reloj-y-algo-mas"])(
  "sin la clave no hace nada: %s",
  async (autorizacion) => {
    const trabajo = vi.fn(async () => 1);
    expect((await atenderReloj(pedido(autorizacion), { trabajo })).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "");
    expect((await atenderReloj(pedido(autorizacion), { trabajo })).status).toBe(401);
    expect(trabajo).not.toHaveBeenCalled();
  },
);

it("hace cada trabajo aunque otro falle, y lo cuenta", async () => {
  const respuesta = await atenderReloj(pedido("Bearer clave-del-reloj"), {
    uno: async () => { throw new Error("se cayó"); },
    dos: async () => 3,
  });
  expect(respuesta.status).toBe(500);
  expect(await respuesta.json()).toEqual({ uno: null, dos: 3 });
  const bien = await atenderReloj(pedido("Bearer clave-del-reloj"), { dos: async () => 3 });
  expect([bien.status, await bien.json()]).toEqual([200, { dos: 3 }]);
});
