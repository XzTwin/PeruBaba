import { afterEach, beforeEach, expect, it, vi } from "vitest";

const pedir = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/al-usarlo", () => ({ pedirClienteNavegador: pedir }));

/** Lo mínimo de Supabase que usa el chat. `suscrito` avisa que ya hay tiempo real. */
function clienteDePrueba() {
  let suscrito = () => {};
  const canal = {
    on: () => canal,
    subscribe: (alCambiar: (estado: string) => void) => {
      suscrito = () => alCambiar("SUBSCRIBED");
      return canal;
    },
  };
  return {
    auth: { getSession: async () => ({ data: { session: { user: { id: "rosa" } } } }) },
    channel: vi.fn(() => canal),
    removeChannel: vi.fn(async () => "ok"),
    rpc: vi.fn(async () => ({ data: 2 })),
    suscrito: () => suscrito(),
  };
}

let pagina: EventTarget & { hidden: boolean };
let ventana: EventTarget;

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  pedir.mockReset();
  ventana = new EventTarget();
  pagina = Object.assign(new EventTarget(), {
    cookie: "sb-demo-auth-token=abc",
    hidden: false,
    readyState: "complete",
  });
  vi.stubGlobal("document", pagina);
  vi.stubGlobal("window", ventana);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const escuchar = async () => {
  const { escucharChat } = await import("@/lib/chat/conexion");
  const oyente = vi.fn();
  escucharChat(oyente);
  await vi.advanceTimersByTimeAsync(0);
  return oyente;
};

it("si internet se corta al cargar, el chat se conecta apenas vuelve", async () => {
  const cliente = clienteDePrueba();
  pedir.mockRejectedValueOnce(new Error("sin internet")).mockResolvedValue(cliente);
  const oyente = await escuchar();
  expect(cliente.channel).not.toHaveBeenCalled();

  ventana.dispatchEvent(new Event("online"));
  await vi.advanceTimersByTimeAsync(0);
  expect(cliente.channel).toHaveBeenCalledOnce();
  cliente.suscrito();
  expect(oyente).toHaveBeenLastCalledWith({ evento: "revisar" });
});

it("sin tiempo real revisa cada 15 segundos, con un solo canal", async () => {
  const cliente = clienteDePrueba();
  pedir.mockResolvedValue(cliente);
  const oyente = await escuchar();
  await vi.advanceTimersByTimeAsync(45_000);
  expect(oyente).toHaveBeenCalledTimes(3);
  expect(cliente.channel).toHaveBeenCalledOnce();

  // Con tiempo real ya no hace falta preguntar.
  cliente.suscrito();
  await vi.advanceTimersByTimeAsync(45_000);
  expect(oyente).toHaveBeenCalledTimes(4);
});

it("con la app escondida un minuto se desconecta, y al volver se conecta otra vez", async () => {
  const cliente = clienteDePrueba();
  pedir.mockResolvedValue(cliente);
  await escuchar();
  cliente.suscrito();

  pagina.hidden = true;
  pagina.dispatchEvent(new Event("visibilitychange"));
  await vi.advanceTimersByTimeAsync(59_000);
  expect(cliente.removeChannel).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(2_000);
  expect(cliente.removeChannel).toHaveBeenCalledOnce();

  pagina.hidden = false;
  pagina.dispatchEvent(new Event("visibilitychange"));
  await vi.advanceTimersByTimeAsync(0);
  expect(cliente.channel).toHaveBeenCalledTimes(2);
});

it("a quien no entró no le descarga nada del chat", async () => {
  Object.assign(pagina, { cookie: "distrito=lince" });
  await escuchar();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(pedir).not.toHaveBeenCalled();
});
