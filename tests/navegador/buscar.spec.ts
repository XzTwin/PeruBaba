import type { Page } from "@playwright/test";

import { crearCuenta, expect, test } from "./ayudas";

const titulos = (page: Page) => page.getByRole("main").getByRole("article").getByRole("heading");
const precios = (page: Page) =>
  page
    .getByRole("article")
    .locator(".etiqueta-precio")
    .evaluateAll((todos) => todos.map((uno) => Number(uno.textContent!.replace(/[^\d.]/g, ""))));

/** En el celular los filtros están en un panel; en computadora, a un lado. */
async function filtrar(page: Page, celular: boolean, elegir: (donde: ReturnType<Page["locator"]>) => Promise<void>) {
  if (!celular) return elegir(page.getByRole("complementary", { name: "Filtros" }));
  await page.getByRole("button", { name: "Filtros" }).click();
  const panel = page.getByRole("dialog", { name: "Filtros" });
  await elegir(panel);
  await panel.getByRole("button", { name: "Ver resultados" }).click();
  await expect(panel).toHaveCount(0);
}

test("desde el inicio encuentra aunque escriba con faltas", async ({ page }, info) => {
  await page.goto("/");
  await page.getByRole("searchbox").fill("silla de ofisina");
  await page.getByRole("searchbox").press("Enter");
  await expect(page).toHaveURL("/buscar?q=silla+de+ofisina");
  await expect(page.getByRole("heading", { level: 1, name: "«silla de ofisina»" })).toBeVisible();
  await expect(titulos(page).first()).toHaveText("Silla de oficina con ruedas");
  if (info.project.name === "celular") {
    const barra = page.getByRole("navigation", { name: "Principal" });
    await expect(barra.locator("[aria-current=page]")).toHaveText("Buscar");
  }
});

test("si busca antes de que termine de cargar, la barra no se queda en Inicio", async ({
  page,
  context,
}, info) => {
  test.skip(info.project.name !== "celular", "en computadora no hay barra de abajo");
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  await page.goto("/", { waitUntil: "commit" });
  await page.getByRole("searchbox").fill("silla");
  await page.getByRole("searchbox").press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "«silla»" })).toBeVisible();
  const marcada = page.getByRole("navigation", { name: "Principal" }).locator("[aria-current=page]");
  await expect(marcada).toHaveText("Buscar");
});

test("los filtros se suman, quedan en la dirección y se quitan", async ({ page }, info) => {
  const celular = info.project.name === "celular";
  await page.goto("/buscar");
  await expect(titulos(page).first()).toBeVisible();

  await filtrar(page, celular, async (filtros) => {
    await filtros.getByLabel("Categoría").selectOption({ label: "Muebles" });
    if (!celular) await expect(page).toHaveURL("/buscar?categoria=muebles");
    await filtros.getByLabel("Precio Hasta").fill("250");
    await filtros.getByLabel("Precio Hasta").blur();
  });
  await expect(page).toHaveURL("/buscar?categoria=muebles&max=250");
  await expect(page.getByRole("heading", { level: 1, name: "Muebles" })).toBeVisible();
  await expect.poll(async () => Math.max(...(await precios(page)))).toBeLessThanOrEqual(250);

  await page.getByLabel("Ordenar").selectOption("Precio: de menor a mayor");
  await expect(page).toHaveURL(/orden=precio-menor/);
  await expect
    .poll(async () => {
      const lista = await precios(page);
      return lista.length > 1 && lista.every((precio, i) => i === 0 || lista[i - 1] <= precio);
    })
    .toBe(true);

  // Otra persona que abre el mismo enlace ve lo mismo.
  const vistos = await titulos(page).allTextContents();
  await page.reload();
  await expect(titulos(page)).toHaveText(vistos);

  await page.getByRole("button", { name: "Quitar filtro: Muebles" }).click();
  await expect(page).toHaveURL("/buscar?max=250&orden=precio-menor");
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Muebles" })).toBeVisible();
  await expect(titulos(page)).toHaveText(vistos);
});

test("al elegir un distrito también muestra los de al lado", async ({ page }, info) => {
  await page.goto("/buscar");
  await filtrar(page, info.project.name === "celular", async (filtros) => {
    await filtros.getByLabel("Distrito", { exact: true }).selectOption({ label: "Jesús María" });
    await expect(filtros.getByLabel("Incluir distritos cercanos")).toBeChecked();
  });
  await expect(page).toHaveURL("/buscar?distrito=150113&cercanos=1");
  const distritos = page.getByRole("article").locator("p span:first-child");
  await expect(distritos.first()).toHaveText("Jesús María");
  expect(new Set(await distritos.allTextContents()).size).toBeGreaterThan(1);
});

test("en el celular, atrás cierra los filtros sin salir de la búsqueda", async ({ page }, info) => {
  test.skip(info.project.name !== "celular", "en computadora los filtros siempre están a la vista");
  await page.goto("/buscar?q=silla");
  await page.getByRole("button", { name: "Filtros" }).click();
  await expect(page.getByRole("dialog", { name: "Filtros" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog", { name: "Filtros" })).toHaveCount(0);
  await expect(page).toHaveURL("/buscar?q=silla");
});

test("«Ver más» alarga la lista", async ({ page }) => {
  await page.goto("/buscar");
  await expect(titulos(page)).toHaveCount(24);
  await page.getByRole("link", { name: "Ver más" }).click();
  await expect(page).toHaveURL("/buscar?hasta=48");
  await expect.poll(() => titulos(page).count()).toBeGreaterThan(30);
});

test("si no hay nada, ofrece una salida", async ({ page }) => {
  await page.goto("/buscar?q=submarino&max=20");
  await expect(page.getByRole("heading", { name: "No encontramos nada así por ahora" })).toBeVisible();
  await page.getByRole("link", { name: "Quitar los filtros" }).click();
  await expect(page).toHaveURL("/buscar?q=submarino");
  await page.getByRole("link", { name: "Ver todo lo que se vende" }).click();
  await expect(titulos(page).first()).toBeVisible();
});

test("sin cuenta, elige su distrito una vez y ve lo que está cerca", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("¿En qué distrito estás?").selectOption({ label: "Lince" });
  await page.getByRole("button", { name: "Ver", exact: true }).click();
  await expect(page.getByText("Lince y alrededores")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Lince y alrededores")).toBeVisible();
  await page.getByRole("link", { name: "Ver todo: Cerca de ti" }).click();
  await expect(page).toHaveURL("/buscar?distrito=150116&cercanos=1");

  await page.goto("/");
  await page.getByRole("button", { name: "Cambiar" }).click();
  await expect(page.getByLabel("¿En qué distrito estás?")).toBeVisible();
});

test("con cuenta, «Cerca de ti» usa el distrito del perfil", async ({ page }) => {
  await crearCuenta(page, { distrito: "Magdalena del Mar", volver: "/", llegaA: "/" });
  await expect(page.getByText("Magdalena del Mar y alrededores")).toBeVisible();
});

test("las categorías del inicio llevan a lo suyo", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Categorías" }).getByText("Libros").click();
  await expect(page).toHaveURL("/buscar?categoria=libros");
  await expect(page.getByRole("heading", { level: 1, name: "Libros" })).toBeVisible();
  await expect(titulos(page).first()).toBeVisible();
});
