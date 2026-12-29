import { createDecipheriv, createECDH, hkdfSync, randomBytes } from "node:crypto";

import { expect, type Page } from "@playwright/test";

import { PUERTO_SUPABASE } from "../../herramientas/puertos-pruebas.mjs";

type Aviso = { titulo: string; cuerpo: string; ruta: string; etiqueta: string };

/**
 * Hace que un navegador pueda activar los avisos. En una prueba no hay servicio de Google ni
 * de Microsoft que los entregue: los recibe el Supabase de prueba, cifrados como de verdad, y
 * aquí se abren con las claves de este navegador.
 */
export async function permitirAvisos(page: Page) {
  const claves = createECDH("prime256v1");
  claves.generateKeys();
  const secreto = randomBytes(16);
  const endpoint = `http://127.0.0.1:${PUERTO_SUPABASE}/push/${crypto.randomUUID()}`;

  await page.context().grantPermissions(["notifications"]);
  await page.addInitScript(
    (datos) => {
      // Todavía no eligió. Al preguntarle, dice que sí.
      let permiso = localStorage.getItem("permiso-prueba") ?? "default";
      Object.defineProperty(Notification, "permission", { get: () => permiso });
      Notification.requestPermission = async () => {
        localStorage.setItem("permiso-prueba", (permiso = "granted"));
        return "granted";
      };
      const suscripcion = (clave: Uint8Array) => ({
        ...datos,
        options: { applicationServerKey: clave.buffer },
        toJSON: () => datos,
        unsubscribe: async () => {
          localStorage.removeItem("suscripcion-prueba");
          return true;
        },
      });
      Object.assign(PushManager.prototype, {
        async subscribe({ applicationServerKey: clave }: { applicationServerKey: Uint8Array }) {
          localStorage.setItem("suscripcion-prueba", JSON.stringify([...clave]));
          return suscripcion(clave);
        },
        async getSubscription() {
          const guardada = localStorage.getItem("suscripcion-prueba");
          return guardada && suscripcion(Uint8Array.from(JSON.parse(guardada)));
        },
      });
    },
    {
      endpoint,
      keys: { p256dh: claves.getPublicKey("base64url"), auth: secreto.toString("base64url") },
    },
  );

  /** Lo contrario de `cifrar`, en src/lib/avisos/web-push.ts. */
  function descifrar(cuerpo: string): Aviso {
    const datos = Buffer.from(cuerpo, "base64url");
    const [sal, suya, cifrado] = [datos.subarray(0, 16), datos.subarray(21, 86), datos.subarray(86)];
    const derivar = (clave: Buffer, con: Buffer, uso: Buffer | string, largo: number) =>
      Buffer.from(hkdfSync("sha256", clave, con, uso, largo));
    const uso = Buffer.concat([Buffer.from("WebPush: info\0"), claves.getPublicKey(), suya]);
    const comun = derivar(claves.computeSecret(suya), secreto, uso, 32);
    const descifrador = createDecipheriv(
      "aes-128-gcm",
      derivar(comun, sal, "Content-Encoding: aes128gcm\0", 16),
      derivar(comun, sal, "Content-Encoding: nonce\0", 12),
    );
    descifrador.setAuthTag(cifrado.subarray(-16));
    const abierto = Buffer.concat([descifrador.update(cifrado.subarray(0, -16)), descifrador.final()]);
    return JSON.parse(abierto.subarray(0, -1).toString());
  }

  async function recibidos() {
    const guardados: { cuerpo: string }[] = await (await fetch(endpoint)).json();
    return guardados.map(({ cuerpo }) => descifrar(cuerpo));
  }

  return {
    recibidos,
    /** Espera el siguiente aviso y se lo entrega al navegador hasta que lo muestre, como haría Google. */
    async recibir(cuantos: number) {
      await expect.poll(async () => (await recibidos()).length, { timeout: 15_000 }).toBe(cuantos);
      const aviso = (await recibidos()).at(-1)!;
      const navegador = await page.context().newCDPSession(page);
      const registro = new Promise<string>((listo) =>
        navegador.on("ServiceWorker.workerRegistrationUpdated", ({ registrations }) => {
          const activo = registrations.find(({ isDeleted }) => !isDeleted);
          if (activo) listo(activo.registrationId);
        }),
      );
      await navegador.send("ServiceWorker.enable");
      const entrega = {
        origin: new URL(page.url()).origin,
        registrationId: await registro,
        data: JSON.stringify(aviso),
      };
      // Muy de vez en cuando, Windows no muestra el primero.
      await expect(async () => {
        await navegador.send("ServiceWorker.deliverPushMessage", entrega);
        await expect.poll(async () => (await avisosALaVista(page)).length, { timeout: 4_000 }).toBe(1);
      }).toPass({ timeout: 20_000 });
      await navegador.detach();
      return aviso;
    },
  };
}

/** Los que se ven ahora en la pantalla del celular. */
export const avisosALaVista = (page: Page) =>
  page.evaluate(async () => {
    const avisos = await (await navigator.serviceWorker.ready).getNotifications();
    return avisos.map(({ title, body, tag }) => ({ title, body, tag }));
  });

/** Toca el que está a la vista y dice qué dirección abre. */
export async function tocarAviso(page: Page) {
  const [trabajador] = page.context().serviceWorkers();
  return trabajador.evaluate(async () => {
    const yo = self as unknown as {
      registration: ServiceWorkerRegistration;
      clients: { openWindow: (direccion: string) => Promise<null> };
      NotificationEvent: new (tipo: string, datos: { notification: Notification }) => Event;
      dispatchEvent: (evento: Event) => boolean;
    };
    // Abrir una ventana de verdad exige el dedo de una persona.
    const abierta = new Promise<string>((listo) => {
      yo.clients.openWindow = async (direccion) => {
        listo(direccion);
        return null;
      };
    });
    const [notification] = await yo.registration.getNotifications();
    yo.dispatchEvent(new yo.NotificationEvent("notificationclick", { notification }));
    return abierta;
  });
}
