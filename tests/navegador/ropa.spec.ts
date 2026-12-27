import type { Locator, Page } from "@playwright/test";

import { crearCuenta, expect, fotoDeCelular, test } from "./ayudas";

const JEAN = "/p/jean-levis-azul-talla-32-dem2a46x";
const tarjetas = (page: Page) => page.getByRole("main").getByRole("article");
const titulo = (page: Page, name: string) =>
  expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
/** Lo que dice la página del producto: talla, prenda… */
const datos = (page: Page) => page.getByRole("main").locator("dl").filter({ visible: true });

test("el inicio lleva a la portada, y la portada a cada parte de la ropa", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Categorías" }).getByText("Ropa y moda").click();
  await expect(page).toHaveURL("/ropa");

  for (const [enlace, ruta, esperado] of [
    ["Mujer", "genero=mujer", "Ropa y moda para mujer"],
    ["Zapatillas", "tipo=zapatillas", "Zapatillas"],
    ["XL", "talla=xl", "Ropa y moda talla XL"],
    ["Levi's", "marca=levis", "Ropa y moda Levi's"],
  ]) {
    await page.goto("/ropa");
    await page.getByRole("main").getByRole("link", { name: enlace, exact: true }).click();
    await expect(page).toHaveURL(`/buscar?categoria=ropa&${ruta}`);
    await titulo(page, esperado);
    await expect(tarjetas(page).first()).toBeVisible();
  }
  await page.goto("/ropa");
  await page.getByRole("link", { name: /^Con detalles/ }).click();
  await expect(page).toHaveURL("/buscar?categoria=ropa&estado=con-detalles");
});

test("desde la portada busca solo ropa y entiende la talla", async ({ page }) => {
  await page.goto("/ropa");
  await page.getByRole("searchbox", { name: "Buscar en ropa y moda" }).fill("casaca talla m");
  await page.getByRole("searchbox").press("Enter");
  await expect(page).toHaveURL("/buscar?q=casaca+talla+m&categoria=ropa");
  await expect(tarjetas(page).first()).toContainText("Casaca de jean, talla M");
  await expect(tarjetas(page).filter({ hasNotText: "Talla M" })).toHaveCount(0);
});

test("los filtros de la ropa van juntos y se sueltan al cambiar de categoría", async ({
  page,
}, info) => {
  const celular = info.project.name === "celular";
  await page.goto("/buscar?categoria=ropa");
  /** En el celular cada dato tiene su botón, que abre los filtros a esa altura. */
  const elegir = async (boton: string, hacer: (filtros: Locator) => Promise<unknown>) => {
    if (!celular) return hacer(page.getByRole("complementary", { name: "Filtros" }));
    await page.getByRole("button", { name: boton, exact: true }).click();
    const panel = page.getByRole("dialog", { name: "Filtros" });
    await expect(panel.getByRole("group", { name: boton })).toBeInViewport();
    await hacer(panel);
    await panel.getByRole("button", { name: "Ver resultados" }).click();
  };

  await elegir("Talla", (filtros) => filtros.getByText("M", { exact: true }).click());
  await expect(page).toHaveURL("/buscar?categoria=ropa&talla=m");
  await titulo(page, "Ropa y moda talla M");
  await expect(tarjetas(page).filter({ hasNotText: "Talla M" })).toHaveCount(0);

  // Una zapatilla no tiene talla M: el filtro que ya no sirve se quita.
  await elegir("Prenda", (filtros) =>
    filtros.getByLabel("Prenda").selectOption({ label: "Zapatillas" }),
  );
  await expect(page).toHaveURL("/buscar?categoria=ropa&tipo=zapatillas");
  await titulo(page, "Zapatillas");
  await expect(tarjetas(page).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Quitar filtro: Talla M" })).toHaveCount(0);

  await elegir(celular ? "Talla" : "", (filtros) =>
    filtros.getByLabel("Categoría").selectOption({ label: "Muebles" }),
  );
  await expect(page).toHaveURL("/buscar?categoria=muebles");
  await titulo(page, "Muebles");
});

test("la página de una prenda dice su talla y lleva a otras parecidas", async ({ page }) => {
  await page.goto(JEAN);
  await expect(datos(page)).toHaveText(
    "Talla32Para quiénHombrePrendaPantalones y jeansMarcaLevi's",
  );
  await expect(page.locator("meta[name=description]")).toHaveAttribute(
    "content",
    /^Talla 32\. Buen estado, en Magdalena del Mar\./,
  );
  await page.getByRole("link", { name: "Ver más en Pantalones y jeans" }).click();
  await expect(page).toHaveURL("/buscar?categoria=ropa&tipo=pantalones");
  await titulo(page, "Pantalones y jeans");
});

/** Llega al segundo paso para vender, con una foto. */
async function empezarAVender(page: Page) {
  await crearCuenta(page, { volver: "/vender" });
  await page.getByLabel("Elegir fotos del producto").setInputFiles(await fotoDeCelular());
  await siguiente(page);
}
const siguiente = (page: Page) => page.getByRole("button", { name: "Siguiente" }).click();

test("al vender ropa, el título ya marca los datos; después se pueden cambiar", async ({ page }) => {
  await empezarAVender(page);
  await page.getByLabel("¿Qué vendes?").fill("Casaca de niña azul, talla 8");
  await page.getByLabel("¿Cuánto pides?").fill("40");
  await expect(page.getByRole("radio", { name: "Ropa y moda" })).toBeChecked();
  await expect(page.getByText("Paso 2 de 4")).toBeVisible();
  await siguiente(page);

  await titulo(page, "Unos datos más");
  await expect(page.getByRole("checkbox", { name: "Niña" })).toBeChecked();
  await expect(page.getByLabel("¿Qué prenda es?")).toHaveValue("casacas");
  await expect(page.getByRole("radio", { name: "8", exact: true })).toBeChecked();
  await page.getByLabel("¿De qué marca es?").fill("  ZARA ");
  await siguiente(page);
  await titulo(page, "Último paso");
  await page.getByText("Como nuevo").click();
  await page.getByRole("button", { name: "Publicar" }).click();

  await expect(page.getByRole("heading", { name: "Es tu publicación" })).toBeVisible();
  await expect(datos(page)).toHaveText("Talla8Para quiénNiñaPrendaCasacas y abrigosMarcaZara");
  const suya = page.url();
  await page.goto("/buscar?categoria=ropa&genero=nina&talla=edad-8&marca=zara&orden=recientes");
  await expect(page.getByRole("link", { name: "Casaca de niña azul, talla 8" }).first()).toBeVisible();

  // Al cambiar de prenda, la talla vuelve a preguntarse.
  await page.goto(suya);
  await page.getByRole("link", { name: "Editar" }).click();
  await expect(page.getByLabel("¿De qué marca es?")).toHaveValue("Zara");
  await page.getByLabel("¿Qué vendes?").fill("Zapatillas de niña");
  await page.getByLabel("¿Qué prenda es?").selectOption("Zapatillas");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Elige la talla. Si no la ves, elige «Otra».")).toBeVisible();
  await page.getByText("30", { exact: true }).click();
  await page.getByLabel("¿De qué marca es?").fill("");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados")).toBeVisible();
  await expect(datos(page)).toHaveText("Talla30Para quiénNiñaPrendaZapatillas");
});

test("si el título no lo dice, pregunta solo lo necesario", async ({ page }) => {
  await empezarAVender(page);
  await page.getByLabel("¿Qué vendes?").fill("Casaca azul");
  await page.getByLabel("¿Cuánto pides?").fill("40");
  await siguiente(page);

  // Sin saber para quién es, todavía no se puede preguntar la talla.
  await expect(page.getByRole("group", { name: "¿Qué talla es?" })).toHaveCount(0);
  await siguiente(page);
  await expect(page.getByText("Marca para quién es.")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Mujer" })).toBeFocused();
  await page.getByText("Hombre", { exact: true }).click();
  await expect(page.getByText("Marca para quién es.")).toHaveCount(0);
  await siguiente(page);
  await expect(page.getByText("Elige la talla.")).toBeVisible();
  await page.getByText("L", { exact: true }).click();

  // Una cartera no tiene talla.
  await page.getByLabel("¿Qué prenda es?").selectOption("Carteras y mochilas");
  await expect(page.getByRole("group", { name: "¿Qué talla es?" })).toHaveCount(0);
  await siguiente(page);
  await titulo(page, "Último paso");
  await expect(page.getByText("Paso 4 de 4")).toBeVisible();

  // Y si no era ropa, esas preguntas desaparecen.
  await page.getByRole("button", { name: "Volver" }).click();
  await titulo(page, "Unos datos más");
  await page.getByRole("button", { name: "Volver" }).click();
  await page.getByText("Otros", { exact: true }).click();
  await expect(page.getByText("Paso 2 de 3")).toBeVisible();
  await siguiente(page);
  await titulo(page, "Último paso");
});

test("lo elegido se guarda si lo deja a medias", async ({ page }) => {
  await empezarAVender(page);
  await page.getByLabel("¿Qué vendes?").fill("Polo de mujer");
  await page.getByLabel("¿Cuánto pides?").fill("20");
  await siguiente(page);
  await page.getByText("S", { exact: true }).click();
  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page).toHaveURL("/");

  await page.goto("/vender?paso=3");
  await titulo(page, "Unos datos más");
  await expect(page.getByRole("checkbox", { name: "Mujer" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "S", exact: true })).toBeChecked();
});
