import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, expect, it } from "vitest";

import { crearSupabaseLocal, type SupabaseLocal } from "../../herramientas/supabase-local.mjs";

let local: SupabaseLocal;

const nuevoCliente = () =>
  createClient("http://127.0.0.1:54321", local.clavePublica, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (entrada, opciones) => local.atender(new Request(entrada, opciones)) },
  });

beforeAll(async () => {
  local = await crearSupabaseLocal({ semillas: false });
});
afterAll(() => local.cerrar());

it("un pedido que falla no borra la sesión de quien entra en ese momento", async () => {
  let entrando = true;
  async function fallarSeguido() {
    while (entrando) {
      await nuevoCliente().from("perfiles").select("columna_que_no_existe");
      await new Promise((seguir) => setTimeout(seguir));
    }
  }
  async function entrar(numero: number) {
    const cliente = nuevoCliente();
    const email = `persona${numero}@demo.test`;
    await cliente.auth.signInWithOtp({ email });
    await cliente.auth.verifyOtp({ email, token: local.ultimoCodigo(email)!, type: "email" });
    return (await cliente.auth.getUser()).data.user?.email;
  }

  const ruido = [fallarSeguido(), fallarSeguido()];
  const correos = await Promise.all([1, 2, 3, 4, 5, 6].map(entrar)).finally(() => {
    entrando = false;
  });
  await Promise.all(ruido);

  expect(correos).toEqual([1, 2, 3, 4, 5, 6].map((n) => `persona${n}@demo.test`));
});
