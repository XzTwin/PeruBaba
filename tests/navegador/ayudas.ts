import { expect, test as base, type Page, type TestInfo } from "@playwright/test";
import sharp from "sharp";

import { DIBUJOS, dibujar } from "../../herramientas/dibujos.mjs";
import { PUERTO_SUPABASE } from "../../herramientas/puertos-pruebas.mjs";

const BUZON = `http://127.0.0.1:${PUERTO_SUPABASE}/buzon.json`;

/**
 * Una cuenta de ejemplo distinta por tamaño de pantalla. Las pruebas corren a la
 * vez y pedir un código anula el anterior de esa misma cuenta.
 */
export const cuentaDemo = (info: TestInfo, celular: string, escritorio: string) =>
  `${info.project.name === "celular" ? celular : escritorio}@demo.test`;

/** Correo nuevo en cada prueba, para que una no afecte a otra. */
export const correoNuevo = () => `persona-${crypto.randomUUID().slice(0, 8)}@demo.test`;

type Mensaje = { subject: string; html: string };

export async function ultimoCorreo(correo: string): Promise<Mensaje> {
  let mensajes: Mensaje[] = [];
  await expect
    .poll(async () => {
      const respuesta = await fetch(`${BUZON}?correo=${encodeURIComponent(correo)}`);
      mensajes = await respuesta.json();
      return mensajes.length;
    })
    .toBeGreaterThan(0);
  return mensajes[0];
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

/** Espera a que terminen las animaciones: mientras duran, nada está en su sitio. */
export const quieta = (page: Page) =>
  page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));

/** Igual que `test`, pero falla si la página deja errores en la consola. */
export const test = base.extend<{ errores: string[] }>({
  errores: [
    async ({ page }, usar) => {
      const errores: string[] = [];
      page.on("pageerror", (error) => errores.push(error.message));
      page.on("console", (mensaje) => {
        if (mensaje.type() !== "error") return;
        // El navegador anota toda respuesta 4xx, también las que la app espera
        // (un código equivocado) y muestra bien a la persona.
        if (mensaje.text().startsWith("Failed to load resource")) return;
        errores.push(mensaje.text());
      });
      await usar(errores);
      expect(errores, "errores en la consola").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
