import {
  codigoDe,
  correoNuevo,
  crearCuenta,
  escribirCodigo,
  expect,
  pedirCodigo,
  test,
} from "./ayudas";

const VENTILADOR = "/p/ventilador-de-pedestal-3-velocidades-dem2aa7x";

test("sin cuenta: entra, y lo que quería guardar ya está guardado", async ({ page }) => {
  const correo = correoNuevo();
  await page.goto(VENTILADOR);
  const titulo = (await page.getByRole("heading", { level: 1 }).textContent())!;
  await page.getByRole("button", { name: "Guardar en favoritos" }).click();
  await expect(page.getByRole("heading", { name: "Entra para guardarlo" })).toBeVisible();
  await pedirCodigo(page, correo);
  await escribirCodigo(page, await codigoDe(correo));
  await page.getByLabel("Tu nombre").fill("Guarda Cosas");
  await page.getByLabel("Tu distrito").selectOption({ label: "Lince" });
  await page.getByRole("button", { name: "Crear mi cuenta" }).click();

  await expect(page.getByRole("button", { name: "Quitar de favoritos" })).toBeVisible();
  await expect(page).toHaveURL(VENTILADOR);
  await page.goto("/favoritos");
  await expect(page.getByRole("link", { name: titulo })).toBeVisible();
});

test("guarda, quita, y la lista queda al día al volver", async ({ page }) => {
  await crearCuenta(page, { volver: "/favoritos" });
  await expect(page.getByRole("heading", { name: "Todavía no guardas nada" })).toBeVisible();

  await page.goto(VENTILADOR);
  const titulo = (await page.getByRole("heading", { level: 1 }).textContent())!;
  const quitar = page.getByRole("button", { name: "Quitar de favoritos" });
  // El aviso dura cuatro segundos: si la computadora va lenta y se va antes, se guarda otra vez.
  await expect(async () => {
    if (await quitar.isVisible()) await quitar.click();
    await page.getByRole("button", { name: "Guardar en favoritos" }).click();
    await page.getByRole("button", { name: "Ver", exact: true }).click({ timeout: 4_000 });
  }).toPass();
  await expect(page).toHaveURL("/favoritos");
  await page.getByRole("link", { name: titulo }).click();

  await quitar.click();
  await expect(page.getByText("Lo quitamos de tus favoritos")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Todavía no guardas nada" })).toBeVisible();
});

test("si se corta internet al guardar, lo guarda cuando vuelve", async ({ page, context }) => {
  await crearCuenta(page, { volver: "/favoritos" });
  await page.goto(VENTILADOR);
  const corazon = page.getByRole("button", { name: "Guardar en favoritos" });
  await expect(corazon).toBeVisible();
  await context.setOffline(true);
  await corazon.click();
  await expect(page.getByText("Te quedaste sin internet.")).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText("Guardado en tus favoritos")).toBeVisible();
  await expect(page.getByRole("button", { name: "Quitar de favoritos" })).toBeVisible();
});
