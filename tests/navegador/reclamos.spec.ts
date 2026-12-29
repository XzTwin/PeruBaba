import type { Page } from "@playwright/test";

import {
  buzonDe,
  correoNuevo,
  expect,
  nombreUnico,
  nuevoAdministrador,
  test,
  ultimoCorreo,
} from "./ayudas";
import { revisarPantalla } from "./revisar";

async function llenar(page: Page, { nombre, correo }: { nombre: string; correo: string }) {
  await page.getByLabel("Nombre y apellidos").fill(nombre);
  await page.getByLabel("Número").fill("12 345 678");
  await page.getByLabel("Tu correo").fill(correo);
  await page.getByText("La app PeruBaba").click();
  await page.getByText("Reclamo", { exact: true }).click();
  await page.getByLabel("Cuéntanos qué pasó").fill("Publiqué ayer y no aparece al buscar.");
}

const enviar = (page: Page) => page.getByRole("button", { name: "Enviar" });
const constancia = (page: Page) => page.getByRole("heading", { name: "Recibimos tu reclamo" });

test("se presenta sin cuenta, llega la copia y llega la respuesta", async ({ page, browser }, info) => {
  test.slow();
  const nombre = nombreUnico("Gladys");
  const correo = correoNuevo();
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Libro de Reclamaciones" }).click();

  // Dice de una vez todo lo que falta y lleva a lo primero.
  await enviar(page).click();
  await expect(page.getByLabel("Nombre y apellidos")).toBeFocused();
  await expect(page.getByText("El DNI tiene 8 números.")).toBeVisible();
  await expect(page.getByText("Elige una de las dos.")).toHaveCount(2);
  await revisarPantalla(page, "el Libro con todo por llenar");

  await llenar(page, { nombre, correo });
  await page.getByLabel("Quiero la respuesta también por carta").check();
  await enviar(page).click();
  await expect(page.getByText("Escribe tu dirección para enviarte la carta.")).toBeVisible();
  await page.getByLabel("Dirección (opcional)").fill("Jr. Los Pinos 123, Lince");
  await enviar(page).click();

  await expect(constancia(page)).toBeFocused();
  await revisarPantalla(page, "la constancia");
  const [numero] = (await page.getByText(/^N\.° /).textContent())!.match(/\d{6}-\d{4}/)!;
  const copia = await ultimoCorreo(correo, /^Recibimos tu reclamo/);
  expect(copia.subject).toContain(numero);
  for (const dato of [nombre, "12345678", "Jr. Los Pinos 123, Lince", "no aparece al buscar"]) {
    expect(copia.html).toContain(dato);
  }

  // Impresa, solo queda la hoja.
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("banner")).toBeHidden();
  await expect(page.getByRole("contentinfo")).toBeHidden();
  await expect(constancia(page)).toBeHidden();
  await expect(page.getByRole("heading", { name: "Hoja de reclamación" })).toBeVisible();

  const admin = await nuevoAdministrador(browser, info);
  await admin.goto("/admin");
  await expect(admin.getByRole("link", { name: /^Reclamos/ })).toBeVisible();
  await revisarPantalla(admin, "el panel");
  await admin.getByRole("link", { name: /^Reclamos/ }).click();
  await admin.getByRole("link", { name: new RegExp(nombre) }).click();
  await expect(admin.getByText("Pidió la respuesta también por carta.")).toBeVisible();
  await revisarPantalla(admin, "un reclamo");
  await admin.getByLabel("Tu respuesta").fill("Ya aparece al buscar.\n\nGracias por avisarnos.");
  await admin.getByRole("button", { name: "Enviar respuesta" }).click();
  await expect(admin.getByText(`Ya le enviamos tu respuesta a ${correo}.`)).toBeVisible();
  await expect(admin.getByLabel("Tu respuesta")).toHaveCount(0);
  expect((await ultimoCorreo(correo, /^Respuesta a tu reclamo/)).html).toContain("Ya aparece al buscar.");
  await admin.context().close();
});

test("si la respuesta se pierde en el camino, no queda presentado dos veces", async ({ page }) => {
  const correo = correoNuevo();
  let intentos = 0;
  await page.route("**/libro-de-reclamaciones*", async (route) => {
    if (route.request().method() !== "POST" || intentos++ > 0) return route.fallback();
    await route.fetch();
    await route.abort();
  });
  await page.goto("/libro-de-reclamaciones");
  await llenar(page, { nombre: "Hugo Sin Señal", correo });
  await enviar(page).click();
  await expect(constancia(page)).toBeVisible({ timeout: 15_000 });
  expect(intentos).toBeGreaterThan(1);
  await ultimoCorreo(correo, /^Recibimos tu reclamo/);
  expect(await buzonDe(correo)).toHaveLength(1);
});
