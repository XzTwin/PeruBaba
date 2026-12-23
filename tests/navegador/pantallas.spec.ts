import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { correoNuevo, cuentaDemo, entrarComo, expect, pedirCodigo, test } from "./ayudas";

const PUBLICAS = [
  "/",
  "/buscar",
  "/mensajes",
  "/perfil",
  "/entrar?volver=/vender&motivo=vender",
  "/u/rosaq234",
  "/terminos",
  "/privacidad",
  "/no-existe",
];
const CON_CUENTA = ["/", "/vender", "/mensajes", "/perfil", "/perfil/editar", "/u/dsaz2mgd"];

/** Contraste, nombres para lectores de pantalla, desborde y tamaño para el dedo. */
async function revisar(page: Page, ruta: string) {
  await page.goto(ruta);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByLabel("Cargando")).toHaveCount(0);
  // Las animaciones de entrada bajan el contraste mientras duran.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect.soft(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    `accesibilidad en ${ruta}`,
  ).toEqual([]);

  const { sobra, chicos } = await page.evaluate(() => {
    const visibles = [...document.querySelectorAll<HTMLElement>("a, button, input, select")]
      .map((e) => ({ e, caja: e.getBoundingClientRect(), estilo: getComputedStyle(e) }))
      .filter(({ caja, estilo }) => caja.width > 1 && caja.height > 1 && estilo.display !== "inline");
    return {
      sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      chicos: visibles
        .filter(({ caja }) => Math.min(caja.width, caja.height) < 44)
        .map(({ e, caja }) => `${e.textContent || e.ariaLabel} ${caja.width}x${caja.height}`),
    };
  });
  expect.soft(sobra, `desborde horizontal en ${ruta}`).toBeLessThanOrEqual(0);
  expect.soft(chicos, `zonas táctiles menores a 44 px en ${ruta}`).toEqual([]);
}

test("las pantallas sin cuenta son accesibles y entran en la pantalla", async ({ page }) => {
  test.setTimeout(90_000);
  for (const ruta of PUBLICAS) await revisar(page, ruta);
});

test("las pantallas con cuenta son accesibles y entran en la pantalla", async ({ page }, info) => {
  test.setTimeout(90_000);
  await entrarComo(page, cuentaDemo(info, "rosa", "diego"));
  for (const ruta of CON_CUENTA) await revisar(page, ruta);
});

for (const { caso, ancho, letra } of [
  { caso: "en un celular muy angosto", ancho: 320, letra: "100%" },
  { caso: "con la letra grande", ancho: 360, letra: "130%" },
]) {
  test(`${caso} nada se corta`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 640 });
    const revisarAncho = async (pantalla: string) => {
      const sobra = await page.evaluate((tamano) => {
        document.documentElement.style.fontSize = tamano;
        return document.documentElement.scrollWidth - document.documentElement.clientWidth;
      }, letra);
      expect.soft(sobra, pantalla).toBeLessThanOrEqual(0);
    };
    for (const ruta of ["/", "/perfil", "/u/rosaq234", "/privacidad", "/entrar"]) {
      await page.goto(ruta);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await revisarAncho(ruta);
    }
    await pedirCodigo(page, correoNuevo());
    await revisarAncho("código");
  });
}

test("la barra de abajo navega y marca dónde estás", async ({ page }, info) => {
  test.skip(info.project.name !== "celular", "solo existe en el celular");
  await page.goto("/");
  const barra = page.getByRole("navigation", { name: "Principal" });
  for (const [seccion, ruta] of [
    ["Buscar", "/buscar"],
    ["Mensajes", "/mensajes"],
    ["Perfil", "/perfil"],
    ["Inicio", "/"],
  ]) {
    await barra.getByRole("link", { name: seccion }).click();
    await expect(page).toHaveURL(ruta);
    await expect(barra.getByRole("link", { name: seccion })).toHaveAttribute("aria-current", "page");
    await expect(barra.locator("[aria-current=page]")).toHaveCount(1);
  }
});

test("se puede usar con teclado", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const saltar = page.getByRole("link", { name: "Saltar al contenido" });
  await expect(saltar).toBeFocused();
  await expect(saltar).toBeInViewport();
  const primerEnlace = page.getByRole("main").getByRole("link").first();
  await expect(primerEnlace).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(primerEnlace).toBeFocused();
});

test("si se corta internet, avisa y se recupera", async ({ page, context }) => {
  await page.goto("/buscar");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByText("Te quedaste sin internet.")).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText("Te quedaste sin internet.")).toBeHidden();
});

test("sin internet, entrar explica qué hacer y no pierde el correo", async ({ page, context }) => {
  await page.goto("/entrar");
  await page.getByLabel("Tu correo").fill("ana@demo.test");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Enviarme el código" }).click();
  await expect(page.getByText("No pudimos conectarnos. Revisa tu internet")).toBeVisible();
  await expect(page.getByLabel("Tu correo")).toHaveValue("ana@demo.test");
  await context.setOffline(false);
});

test("nadie puede mostrar la app dentro de otra web", async ({ request }) => {
  const cabeceras = (await request.get("/entrar")).headers();
  expect(cabeceras["x-frame-options"]).toBe("DENY");
  expect(cabeceras["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(cabeceras["x-content-type-options"]).toBe("nosniff");
  expect(cabeceras["x-powered-by"]).toBeUndefined();
});

test("se puede instalar en el celular", async ({ request }) => {
  const manifiesto = await (await request.get("/manifest.webmanifest")).json();
  expect(manifiesto).toMatchObject({ display: "standalone", start_url: "/", lang: "es-PE" });
  for (const { src } of manifiesto.icons) expect((await request.get(src)).ok(), src).toBe(true);
});
