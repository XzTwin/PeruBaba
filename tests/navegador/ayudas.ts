import {
  expect,
  test as base,
  type Browser,
  type Page,
  type TestInfo,
} from "@playwright/test";
import sharp from "sharp";

import { DIBUJOS, dibujar } from "../../herramientas/dibujos.mjs";
import { PUERTO_SUPABASE } from "../../herramientas/puertos-pruebas.mjs";

const BASE = `http://127.0.0.1:${PUERTO_SUPABASE}`;

/**
 * Una cuenta de ejemplo distinta por tamaño de pantalla. Las pruebas corren a la
 * vez y pedir un código anula el anterior de esa misma cuenta.
 */
export const cuentaDemo = (info: TestInfo, celular: string, escritorio: string) =>
  `${info.project.name === "celular" ? celular : escritorio}@demo.test`;

/** Correo nuevo en cada prueba, para que una no afecte a otra. */
export const correoNuevo = () => `persona-${crypto.randomUUID().slice(0, 8)}@demo.test`;

type Mensaje = { subject: string; html: string };

/** Todos los correos que le llegaron, el último primero. */
export const buzonDe = async (correo: string): Promise<Mensaje[]> =>
  (await fetch(`${BASE}/buzon.json?correo=${encodeURIComponent(correo)}`)).json();

/** Si no se dice otro asunto, el que trae el código para entrar. */
export async function ultimoCorreo(correo: string, asunto = /^\d{6} /): Promise<Mensaje> {
  let encontrado: Mensaje | undefined;
  await expect
    .poll(async () => {
      encontrado = (await buzonDe(correo)).find(({ subject }) => asunto.test(subject));
      return encontrado;
    }, { timeout: 15_000 })
    .toBeDefined();
  return encontrado!;
}

export const codigoDe = async (correo: string) =>
  (await ultimoCorreo(correo)).subject.match(/\d{6}/)![0];

export async function pedirCodigo(page: Page, correo: string) {
  await page.getByLabel("Tu correo").fill(correo);
  await page.getByRole("button", { name: "Enviarme el código" }).click();
  await expect(page.getByRole("heading", { name: "Revisa tu correo" })).toBeVisible();
}

export async function escribirCodigo(page: Page, codigo: string) {
  await page.getByLabel("Código de 6 números").fill(codigo);
}

/** Entra con una cuenta que ya tiene perfil. */
export async function entrarComo(page: Page, correo: string, volver = "/perfil") {
  await page.goto(`/entrar?volver=${encodeURIComponent(volver)}`);
  await pedirCodigo(page, correo);
  await escribirCodigo(page, await codigoDe(correo));
  await page.waitForURL((url) => url.pathname === volver);
}

/** Crea una cuenta desde cero. */
export async function crearCuenta(
  page: Page,
  {
    nombre = "Marisol Prueba",
    distrito = "Lince",
    volver = "/perfil",
    llegaA,
  }: { nombre?: string; distrito?: string; volver?: string; llegaA?: string } = {},
) {
  const correo = correoNuevo();
  await page.goto(`/entrar?volver=${encodeURIComponent(volver)}`);
  await pedirCodigo(page, correo);
  await escribirCodigo(page, await codigoDe(correo));
  await page.waitForURL("**/bienvenida**");
  await page.getByLabel("Tu nombre").fill(nombre);
  await page.getByLabel("Tu distrito").selectOption({ label: distrito });
  await page.getByRole("button", { name: "Crear mi cuenta" }).click();
  await page.waitForURL((url) => url.pathname === (llegaA ?? volver));
  return correo;
}

/** Una foto como la de un celular: grande, y con el lugar donde se tomó. */
export async function fotoDeCelular(i = 0, ancho = 2400, alto = 1800) {
  const buffer = await sharp(Buffer.from(dibujar({ dibujo: DIBUJOS[i] }, 0, ancho, alto)))
    .jpeg({ quality: 90 })
    .withExif({ IFD3: { GPSLatitudeRef: "S", GPSLatitude: "12/1 2/1 0/1" } })
    .toBuffer();
  return { name: `foto-${i}.jpg`, mimeType: "image/jpeg", buffer };
}

/** Pone algo a la venta, desde el primer paso. Devuelve la ruta de la publicación. */
export async function publicarAlgo(page: Page, titulo: string) {
  const siguiente = page.getByRole("button", { name: "Siguiente" });
  await page.getByLabel("Elegir fotos del producto").setInputFiles(await fotoDeCelular());
  await expect(page.getByRole("status", { name: /foto/ })).toHaveCount(0);
  await siguiente.click();
  await page.getByLabel("¿Qué vendes?").fill(titulo);
  await page.getByLabel("¿Cuánto pides?").fill("40");
  await siguiente.click();
  await page.getByText("Buen estado").click();
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByRole("heading", { name: "Es tu publicación" })).toBeVisible();
  return new URL(page.url()).pathname;
}

/** Otra persona, con su cuenta y en su propio equipo. */
export async function otraPersona(browser: Browser, info: TestInfo, nombre: string, volver: string) {
  const { baseURL, viewport } = info.project.use;
  const contexto = await browser.newContext({ baseURL, viewport });
  const page = await contexto.newPage();
  const correo = await crearCuenta(page, { nombre, volver });
  return { page, correo };
}

export const nombrarAdministrador = (correo: string) =>
  fetch(`${BASE}/nombrar-administrador?correo=${encodeURIComponent(correo)}`);

/** Con su propia cuenta: así dos pruebas a la vez no se quitan el código para entrar. */
export async function nuevoAdministrador(browser: Browser, info: TestInfo) {
  const { page, correo } = await otraPersona(browser, info, "Marta Revisa", "/perfil");
  await nombrarAdministrador(correo);
  return page;
}

/** Lo que Supabase Cron pide una vez al día. */
export const limpiar = async () => (await fetch(`${BASE}/limpiar`)).json();

/** "Elena Kqwzbt": para encontrar lo suyo entre lo de otras pruebas. Los nombres no llevan números. */
export const nombreUnico = (nombre: string) =>
  `${nombre} K${Array.from({ length: 5 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join("")}`;

export const RUTA_CONVERSACION = /\/mensajes\/[2-9a-z]{8}$/;
export const chat = (page: Page) => page.getByRole("log");

/** Le escribe a quien vende, desde la publicación. */
export async function preguntar(page: Page, vendedor: string, pregunta = "¿Sigue disponible?") {
  await page.getByRole("link", { name: `Escribirle a ${vendedor}` }).click();
  await page.getByRole("button", { name: pregunta }).click();
  await expect(page).toHaveURL(RUTA_CONVERSACION);
  await expect(chat(page).getByText(pregunta)).toBeVisible();
}

/** Espera a que terminen las animaciones: mientras duran, nada está en su sitio. */
export const quieta = (page: Page) =>
  page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));

/** Igual que `test`, pero falla si la página deja errores en la consola. */
export const test = base.extend<{ errores: string[] }>({
  errores: [
    async ({ page }, usar) => {
      const errores: string[] = [];
      // Algo que no existe no es un error, pero React lo anota si ese dato llega último. Solo ese
      // se perdona: cualquier otra parte que el servidor no pudo dibujar sí cuenta.
      await page.addInitScript(() =>
        addEventListener("error", (evento) => {
          if (evento.error?.digest === "NEXT_HTTP_ERROR_FALLBACK;404") evento.preventDefault();
        }),
      );
      page.on("pageerror", (error) => errores.push(error.message));
      page.on("console", (mensaje) => {
        if (mensaje.type() !== "error") return;
        // El navegador anota toda respuesta 4xx, también las que la app espera
        // (un código equivocado) y muestra bien a la persona.
        if (mensaje.text().startsWith("Failed to load resource")) return;
        // Sin internet, el chat vuelve a intentar conectarse cada tanto.
        if (/^WebSocket.*ERR_INTERNET_DISCONNECTED/.test(mensaje.text())) return;
        errores.push(mensaje.text());
      });
      await usar(errores);
      expect(errores, "errores en la consola").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
