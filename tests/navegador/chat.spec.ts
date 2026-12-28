import type { Browser, Page, TestInfo } from "@playwright/test";

import {
  codigoDe,
  correoNuevo,
  crearCuenta,
  escribirCodigo,
  expect,
  pedirCodigo,
  publicarAlgo,
  test,
  ultimoCorreo,
} from "./ayudas";
import { avisosALaVista, permitirAvisos, tocarAviso } from "./push";

const TELEVISOR = "/p/televisor-de-43-pulgadas-dem2a2bx";
const CONVERSACION = /\/mensajes\/[2-9a-z]{8}$/;

const chat = (page: Page) => page.getByRole("log");
const tocar = (page: Page, nombre: string) => page.getByRole("button", { name: nombre }).click();
const menuMensajes = (page: Page) =>
  page.getByRole("link", { name: /^Mensajes/ }).filter({ visible: true });

const campo = (page: Page) => page.getByLabel("Escribe tu mensaje", { exact: true });

async function escribir(page: Page, texto: string) {
  await campo(page).fill(texto);
  await tocar(page, "Enviar");
}

/** Otra persona, con su cuenta y en su propio equipo. */
async function otraPersona(browser: Browser, info: TestInfo, nombre: string, volver: string) {
  const { baseURL, viewport } = info.project.use;
  const contexto = await browser.newContext({ baseURL, viewport });
  const page = await contexto.newPage();
  const correo = await crearCuenta(page, { nombre, volver });
  return { page, correo };
}

async function preguntar(page: Page, vendedor: string, pregunta: string) {
  await page.getByRole("link", { name: `Escribirle a ${vendedor}` }).click();
  await tocar(page, pregunta);
  await expect(page).toHaveURL(CONVERSACION);
  await expect(chat(page).getByText(pregunta)).toBeVisible();
}

test("sin cuenta: elige una pregunta, se registra y su mensaje ya está enviado", async ({ page }) => {
  await page.goto(TELEVISOR);
  await page.getByRole("link", { name: "Escribirle a Luis" }).click();
  await tocar(page, "¿Cuál es el precio final?");

  await expect(page.getByRole("heading", { name: "Entra para escribirle" })).toBeVisible();
  const correo = correoNuevo();
  await pedirCodigo(page, correo);
  await escribirCodigo(page, await codigoDe(correo));
  await page.getByLabel("Tu nombre").fill("Marisol Compra");
  await page.getByLabel("Tu distrito").selectOption({ label: "Lince" });
  await tocar(page, "Crear mi cuenta");

  await expect(page).toHaveURL(CONVERSACION);
  await expect(page.getByRole("heading", { level: 1, name: "Luis Huamán" })).toBeVisible();
  await expect(chat(page).getByText("¿Cuál es el precio final?")).toBeVisible();
  await expect(chat(page).getByText("Enviado")).toBeVisible();
  // De qué hablan, con su precio, siempre a la vista.
  await expect(page.getByRole("link", { name: /Televisor de 43 pulgadas/ }).filter({ hasText: "S/ 620" })).toBeInViewport();
  // Lo que ya preguntó no se le ofrece otra vez.
  await expect(page.getByRole("button", { name: "¿Sigue disponible?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "¿Cuál es el precio final?" })).toHaveCount(0);

  // Atrás lo deja donde estaba, y desde ahí sigue la misma conversación.
  const conversacion = page.url();
  await page.goBack();
  await expect(page).toHaveURL(TELEVISOR);
  await page.getByRole("link", { name: "Seguir conversando" }).click();
  await expect(page).toHaveURL(conversacion);
});

test("dos personas conversan al instante y quien vende la marca como vendida", async ({ page: vende, browser }, info) => {
  test.slow();
  await crearCuenta(vende, { nombre: "Norma Vende", volver: "/vender" });
  const ruta = await publicarAlgo(vende, "Olla arrocera");
  await vende.goto("/");
  const { page: compra } = await otraPersona(browser, info, "Pedro Compra", ruta);
  await preguntar(compra, "Norma", "¿Sigue disponible?");

  // A quien vende le aparece sin recargar, en el menú y en su lista.
  await expect(menuMensajes(vende)).toHaveAccessibleName(/1 sin leer/);
  await menuMensajes(vende).click();
  await vende.getByRole("link", { name: /Pedro Compra.*Olla arrocera.*¿Sigue disponible\?/ }).click();
  await expect(chat(compra).getByText("Visto")).toBeVisible();
  await expect(vende.getByText("sin leer").filter({ visible: true })).toHaveCount(0);

  await tocar(vende, "Sí, sigue disponible");
  await expect(chat(compra).getByText("Sí, sigue disponible")).toBeVisible();

  // Un teléfono o un enlace de afuera llegan igual, con un consejo para cada quien.
  await escribir(compra, "Escríbeme al 987 654 321");
  await expect(chat(vende).getByText("Escríbeme al 987 654 321")).toBeVisible();
  await expect(chat(vende).getByText("no adelantes dinero ni compartas códigos")).toBeVisible();
  await expect(chat(compra).getByText("Es más seguro seguir conversando por aquí")).toBeVisible();
  await escribir(compra, "Mira: pagos-al-toque.example/norma");
  await tocar(vende, "pagos-al-toque.example/norma");
  const salida = vende.getByRole("dialog", { name: "Vas a salir de PeruBaba" });
  await expect(salida.getByRole("link", { name: "Abrir el enlace" })).toHaveAttribute(
    "href",
    "https://pagos-al-toque.example/norma",
  );
  await tocar(vende, "Quedarme aquí");
  await expect(salida).toHaveCount(0);

  await tocar(vende, "Ya se vendió");
  await tocar(vende, "Marcar como vendida");
  await expect(vende.getByText("¡Felicitaciones por tu venta!")).toBeVisible();
  await expect(vende.getByRole("link", { name: /Olla arrocera.*Vendido/ }).first()).toBeVisible();
  await compra.goto(ruta);
  await expect(compra.getByText("Vendido", { exact: true })).toBeVisible();

  // Una conversación es solo de esas dos personas.
  const { page: curiosa } = await otraPersona(browser, info, "Otra Persona", "/perfil");
  await curiosa.goto(vende.url());
  await expect(curiosa.getByRole("heading", { name: "No encontramos esta conversación" })).toBeVisible();
  await curiosa.context().close();
  await compra.context().close();
});

test("sin internet el mensaje espera y sale solo al volver", async ({ page, context }) => {
  await crearCuenta(page, { volver: TELEVISOR });
  await preguntar(page, "Luis", "¿Dónde hacemos la entrega?");
  await context.setOffline(true);
  await escribir(page, "Puedo ir a Jesús María");
  await expect(chat(page).getByText("Enviando…")).toBeVisible();
  await expect(campo(page)).toHaveValue("");
  await context.setOffline(false);
  await expect(chat(page).getByText("Enviando…")).toHaveCount(0);
  await expect(chat(page).getByText("Puedo ir a Jesús María")).toHaveCount(1);
  await expect(chat(page).getByText("Enviado")).toBeVisible();
});

test("el panel para escribir se cierra con atrás", async ({ page }) => {
  await page.goto(TELEVISOR);
  await page.getByRole("link", { name: "Escribirle a Luis" }).click();
  await expect(page.getByRole("dialog", { name: "Escríbele a Luis" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(TELEVISOR);
});

test("con los avisos activados, se entera aunque no esté mirando", async ({ page: vende, browser }, info) => {
  test.slow();
  const celular = await permitirAvisos(vende);
  await crearCuenta(vende, { nombre: "Norma Avisada", volver: "/vender" });
  const ruta = await publicarAlgo(vende, "Licuadora celeste");
  await expect(vende.getByText("¿Te avisamos cuando te escriban?")).toBeVisible();
  await tocar(vende, "Sí, avísame");
  await expect(vende.getByText("Listo. Te avisaremos aquí.")).toBeVisible();
  await expect(vende.getByRole("button", { name: "Sí, avísame" })).toHaveCount(0);

  const { page: compra } = await otraPersona(browser, info, "Pedro Pregunta", ruta);
  await preguntar(compra, "Norma", "¿Sigue disponible?");
  const suya = new URL(compra.url()).pathname;
  expect(await celular.recibir(1)).toMatchObject({
    titulo: "Pedro Pregunta · Licuadora celeste",
    cuerpo: "¿Sigue disponible?",
    ruta: suya,
  });
  await expect.poll(() => avisosALaVista(vende)).toEqual([
    { title: "Pedro Pregunta · Licuadora celeste", body: "¿Sigue disponible?", tag: suya.split("/")[2] },
  ]);
  expect(new URL(await tocarAviso(vende)).pathname).toBe(suya);

  // Si está leyendo la conversación, no hay nada que avisar.
  await vende.goto(suya);
  await escribir(compra, "¿Me la guardas?");
  await expect(chat(compra).getByText("Visto")).toBeVisible();

  // En un celular prestado, al salir de la cuenta ya no llega nada.
  await vende.goto("/perfil/avisos");
  await expect(vende.getByRole("switch", { name: /En est/ })).toBeChecked();
  await vende.goto("/perfil");
  await tocar(vende, "Cerrar sesión");
  await expect(vende.getByText("Cerraste tu sesión")).toBeVisible();
  await escribir(compra, "¿Hola?");
  await expect(chat(compra).getByText("Enviado")).toBeVisible();
  await compra.waitForTimeout(4_000);
  expect(await celular.recibidos()).toHaveLength(1);
  await compra.context().close();
});

test("si no lo leyó, le llega un correo que lo lleva a la conversación", async ({ page: vende, browser }, info) => {
  test.slow();
  const correo = await crearCuenta(vende, { nombre: "Norma Ocupada", volver: "/vender" });
  const ruta = await publicarAlgo(vende, "Ventilador de pie");
  const { page: compra } = await otraPersona(browser, info, "Pedro Espera", ruta);
  await preguntar(compra, "Norma", "¿Sigue disponible?");

  const { subject, html } = await ultimoCorreo(correo, /te escribió/);
  expect(subject).toBe("Pedro Espera te escribió por «Ventilador de pie»");
  expect(html).toContain("Hola, Norma. Tienes un mensaje sin leer.");
  const [, enlace] = /href="([^"]+)"[^>]*>Responder</.exec(html)!;
  await vende.goto(enlace);
  await expect(chat(vende).getByText("¿Sigue disponible?")).toBeVisible();

  // Desde el mismo correo se llega a donde se apagan.
  const [, ajustes] = /href="([^"]+)"[^>]*>Apágalos aquí</.exec(html)!;
  await vende.goto(ajustes);
  const porCorreo = vende.getByRole("switch", { name: "Por correo" });
  await expect(porCorreo).toBeChecked();
  await porCorreo.uncheck();
  await expect(porCorreo).toBeEnabled();
  await vende.reload();
  await expect(porCorreo).not.toBeChecked();
  await compra.context().close();
});

test("nadie de afuera puede mandar a enviar los correos", async ({ request }) => {
  expect((await request.post("/api/avisos")).status()).toBe(401);
  const headers = { authorization: "Bearer undefined" };
  expect((await request.post("/api/avisos", { headers })).status()).toBe(401);
});
