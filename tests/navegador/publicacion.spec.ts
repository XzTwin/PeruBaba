import type { Browser, Page, TestInfo } from "@playwright/test";

import { crearCuenta, entrarComo, expect, test } from "./ayudas";

const WHATSAPP = "WhatsApp/2.23.20.0 A";
const LAMPARA = "/p/lampara-de-mesa-azul-dem2aa3x";

/** Otra persona, sin cuenta, en su propio celular. */
async function visitante(browser: Browser, info: TestInfo, ruta: string) {
  const contexto = await browser.newContext({ baseURL: info.project.use.baseURL });
  const page = await contexto.newPage();
  await page.goto(ruta);
  return page;
}

const boton = (page: Page, nombre: string) => page.getByRole("button", { name: nombre, exact: true });

test("muestra todo lo que hay que saber antes de comprar", async ({ page }) => {
  await page.goto(LAMPARA);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Lámpara de mesa azul" })).toBeVisible();
  await expect(main.getByText("S/ 65", { exact: true })).toBeVisible();
  await expect(main.getByText(/^Los Olivos · Publicado/)).toBeVisible();
  await expect(main.getByRole("heading", { name: "Como nuevo" })).toBeVisible();
  await expect(main.getByText("Mide 45 cm de alto.")).toBeVisible();
  await expect(main.getByText("No adelantes dinero")).toBeVisible();
  await expect(main.getByRole("link", { name: /Rosa Quispe.*Verificado.*23 reseñas/ })).toHaveAttribute(
    "href",
    "/u/rosaq234",
  );
  await expect(main.getByRole("heading", { name: "Rosa también vende" })).toBeVisible();
  expect(await page.content()).not.toContain("rosa@demo.test");

  // Escribir está siempre a la mano, sin bajar.
  await expect(page.getByRole("button", { name: "Escribirle a Rosa" })).toBeInViewport();
});

test("mientras no hay chat, lo dice", async ({ page }) => {
  await page.goto(LAMPARA);
  await page.getByRole("button", { name: "Escribirle a Rosa" }).click();
  await expect(page.getByRole("dialog")).toContainText("El chat todavía no está listo");
  await boton(page, "Entendido").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("las fotos se pasan, se ven en grande y atrás las cierra", async ({ page }, info) => {
  await page.goto(LAMPARA);
  const galeria = page.getByRole("list", { name: "Fotos del producto" });
  await expect(page.getByText("1 / 3")).toBeVisible();
  if (info.project.name === "celular") {
    await galeria.evaluate((lista) => lista.scrollBy({ left: lista.clientWidth }));
  } else {
    await page.getByRole("button", { name: "Foto siguiente" }).click();
  }
  await expect(page.getByText("2 / 3")).toBeVisible();

  await page.getByRole("button", { name: "Ver foto 2 de 3 en grande" }).click();
  const grande = page.getByRole("dialog", { name: "Fotos de Lámpara de mesa azul" });
  await expect(grande.getByText("2 / 3")).toBeVisible();
  await expect(grande.getByRole("img", { name: "Lámpara de mesa azul, foto 2" })).toBeInViewport();
  await page.goBack();
  await expect(grande).toHaveCount(0);
  await expect(page).toHaveURL(LAMPARA);

  await page.getByRole("button", { name: "Ver foto 2 de 3 en grande" }).click();
  await grande.getByRole("button", { name: "Cerrar" }).click();
  await expect(grande).toHaveCount(0);
});

test("quien vende la edita, la pausa, la vende y la elimina", async ({ page, browser }, info) => {
  const [correo, titulo, precio] =
    info.project.name === "celular"
      ? ["yesenia@demo.test", "Juego de ollas, 2 piezas", "S/\u00a075"]
      : ["carla@demo.test", "Zapatillas de lona azules, talla 39", "S/\u00a065"];
  await entrarComo(page, correo);
  await page.getByRole("link", { name: titulo }).click();
  await expect(page.getByRole("heading", { name: "Es tu publicación" })).toBeVisible();
  const suya = page.url();

  const whatsapp = await page
    .getByRole("link", { name: "Compartir por WhatsApp" })
    .getAttribute("href");
  expect(new URL(whatsapp!).searchParams.get("text")).toBe(
    `Vendo: ${titulo} por ${precio}\n${suya}`,
  );

  await page.getByRole("link", { name: "Editar" }).click();
  await expect(page.getByLabel("¿Qué vendes?")).toHaveValue(titulo);
  await page.getByLabel("¿Cuánto pides?").fill("59.90");
  await page.getByLabel("¿Qué vendes?").fill(`${titulo} (oferta)`);
  await boton(page, "Guardar cambios").click();
  await expect(page.getByText("Cambios guardados")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${titulo} (oferta)`);
  await expect(page.getByRole("main").getByText("S/ 59.90", { exact: true })).toBeVisible();

  // El enlace que ya había compartido sigue sirviendo.
  const otra = await visitante(browser, info, suya);
  await expect(otra.getByRole("heading", { level: 1 })).toHaveText(`${titulo} (oferta)`);

  await boton(page, "Pausar").click();
  await expect(page.getByRole("heading", { name: "Está en pausa" })).toBeVisible();
  await otra.reload();
  await expect(otra.getByRole("heading", { name: "Esta publicación ya no está" })).toBeVisible();

  await boton(page, "Volver a ponerla a la venta").click();
  await expect(page.getByRole("heading", { name: "Es tu publicación" })).toBeVisible();
  await boton(page, "Marcar como vendida").click();
  await expect(page.getByRole("heading", { name: "Ya la vendiste" })).toBeVisible();
  await otra.reload();
  await expect(otra.getByText("Vendido", { exact: true })).toBeVisible();
  await expect(otra.getByRole("button", { name: /Escribirle/ })).toHaveCount(0);
  await expect(otra.getByRole("link", { name: "Ver cosas parecidas" })).toBeVisible();
  await otra.goto(`/buscar?q=${encodeURIComponent(`${titulo} (oferta)`)}`);
  await expect(otra.getByRole("link", { name: `${titulo} (oferta)` })).toHaveCount(0);

  const foto = await page.getByRole("img", { name: `${titulo} (oferta)`, exact: true }).getAttribute("src");
  await boton(page, "Eliminar").click();
  await expect(page.getByRole("alertdialog")).toContainText("no se puede recuperar");
  await boton(page, "No, conservarla").click();
  await boton(page, "Eliminar").click();
  await boton(page, "Sí, eliminar").click();
  await expect(page).toHaveURL("/perfil");
  await expect(page.getByText("Eliminamos tu publicación")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Mis publicaciones" })).toBeVisible();
  await expect(page.getByRole("link", { name: titulo })).toHaveCount(0);
  expect((await page.request.get(foto!)).ok()).toBe(false);
  await otra.goto(suya);
  await expect(otra.getByRole("heading", { name: "Esta publicación ya no está" })).toBeVisible();
  await otra.context().close();
});

test("nadie edita lo que no es suyo", async ({ page }) => {
  await crearCuenta(page);
  await page.goto(LAMPARA);
  await expect(page.getByRole("button", { name: "Escribirle a Rosa" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Eliminar" })).toHaveCount(0);
  await page.goto("/editar/dem2aa3x");
  await expect(page.getByRole("heading", { name: "No encontramos esta página" })).toBeVisible();
});

test("al compartirla por WhatsApp se ve bien", async ({ request, baseURL }) => {
  const respuesta = await request.get(LAMPARA, { headers: { "user-agent": WHATSAPP } });
  const cabeza = (await respuesta.text()).split("</head>")[0];
  expect(cabeza).toContain('property="og:title" content="Lámpara de mesa azul por S/\u00a065"');
  expect(cabeza).toContain('property="og:description" content="Como nuevo, en Los Olivos. Da una luz');
  expect(cabeza).toContain(`property="og:url" content="${baseURL}${LAMPARA}"`);
  expect(cabeza).toContain(`rel="canonical" href="${baseURL}${LAMPARA}"`);
  expect(cabeza).not.toContain("noindex");

  const imagen = cabeza.match(/property="og:image" content="([^"]+)"/)![1];
  const archivo = await request.get(imagen);
  expect(archivo.headers()["content-type"]).toBe("image/jpeg");
  // WhatsApp no muestra imágenes pesadas.
  expect((await archivo.body()).byteLength).toBeLessThan(300_000);
});

test("un enlace que ya no sirve se explica", async ({ page }) => {
  for (const enlace of ["algo-que-ya-no-esta-zzzzzzzz", "x"]) {
    await page.goto(`/p/${enlace}`);
    await expect(page.getByRole("heading", { name: "Esta publicación ya no está" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver qué se vende" })).toBeVisible();
  }
});
