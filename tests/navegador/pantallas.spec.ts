import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import {
  correoNuevo,
  crearCuenta,
  cuentaDemo,
  entrarComo,
  expect,
  fotoDeCelular,
  pedirCodigo,
  quieta,
  test,
} from "./ayudas";

const LAMPARA = "/p/lampara-de-mesa-azul-dem2aa3x";
const CASACA = "/p/casaca-de-jean-talla-m-dem2aa8x";
const PUBLICAS = [
  "/",
  "/ropa",
  "/buscar?categoria=ropa&genero=mujer&talla=m",
  "/buscar?categoria=muebles&distrito=150113&cercanos=1",
  "/buscar?q=submarino",
  LAMPARA,
  CASACA,
  "/p/no-existe",
  "/favoritos",
  "/mensajes",
  "/perfil",
  "/entrar?volver=/vender&motivo=vender",
  "/u/rosaq234",
  "/terminos",
  "/privacidad",
  "/no-existe",
];
const CON_CUENTA = [
  "/",
  "/mensajes",
  "/mensajes/dem3aa2x",
  "/mensajes/zzzzzzzz",
  "/favoritos",
  "/perfil",
  "/perfil/editar",
  "/perfil/avisos",
  "/u/dsaz2mgd",
  LAMPARA,
];

async function revisar(page: Page, ruta: string) {
  await page.goto(ruta);
  // En escritorio, la lista de mensajes y la conversación tienen cada una el suyo.
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await revisarPantalla(page, ruta);
}

/** Contraste, nombres para lectores de pantalla, desborde y tamaño para el dedo. */
async function revisarPantalla(page: Page, ruta: string) {
  await expect(page.getByLabel("Cargando")).toHaveCount(0);
  // Un aviso que se está yendo a mitad de la revisión daría un contraste falso.
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
  await quieta(page);

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect.soft(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    `accesibilidad en ${ruta}`,
  ).toEqual([]);

  const { sobra, chicos } = await page.evaluate(() => {
    const visibles = [...document.querySelectorAll<HTMLElement>("a, button, input, select, textarea")]
      // En una opción se toca todo su recuadro, y en una tarjeta, la tarjeta entera.
      .map((e) => {
        const cubreTodo = getComputedStyle(e, "::after").position === "absolute";
        return e.closest<HTMLElement>(cubreTodo ? "label, article" : "label") ?? e;
      })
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

  if (info.project.name === "celular") {
    // Trae un teléfono y un enlace de afuera.
    await revisar(page, "/mensajes/dem3aa3x");
    await page.getByRole("button", { name: /pago-al-toque/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await revisarPantalla(page, "aviso antes de salir");
  }

  await page.goto("/perfil");
  await page.getByRole("article").getByRole("link").first().click();
  await expect(page.getByRole("heading", { name: "Es tu publicación" })).toBeVisible();
  await revisarPantalla(page, "su publicación");
  await page.getByRole("button", { name: "Eliminar" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await revisarPantalla(page, "confirmar que elimina");
  await page.getByRole("button", { name: "No, conservarla" }).click();
  await page.getByRole("link", { name: "Editar" }).click();
  await expect(page.getByRole("heading", { name: "Editar publicación" })).toBeVisible();
  await revisarPantalla(page, "editar publicación");
});

test("cada paso para vender es accesible y entra en la pantalla", async ({ page }) => {
  await crearCuenta(page, { volver: "/vender" });
  const siguiente = page.getByRole("button", { name: "Siguiente" });
  await siguiente.click();
  await revisarPantalla(page, "faltan fotos");
  await page
    .getByLabel("Elegir fotos del producto")
    .setInputFiles([await fotoDeCelular(0), await fotoDeCelular(1)]);
  await expect(page.getByRole("status", { name: /foto/ })).toHaveCount(0);
  await revisarPantalla(page, "fotos");
  await siguiente.click();
  await siguiente.click();
  await revisarPantalla(page, "faltan datos");
  await page.getByLabel("¿Qué vendes?").fill("Casaca");
  await page.getByLabel("¿Cuánto pides?").fill("1500");
  await revisarPantalla(page, "qué es");
  await siguiente.click();
  await siguiente.click();
  await expect(page.getByText("Marca para quién es.")).toBeVisible();
  await revisarPantalla(page, "faltan los datos de la ropa");
  for (const quien of ["Mujer", "Niño"]) await page.getByText(quien, { exact: true }).click();
  await revisarPantalla(page, "datos de la ropa");
  await page.getByText("Única", { exact: true }).click();
  await siguiente.click();
  await page.getByText("Con detalles").click();
  await page.getByRole("button", { name: "Publicar" }).click();
  await revisarPantalla(page, "último paso");
});

test("los paneles que se abren encima son accesibles", async ({ page }, info) => {
  await page.goto(LAMPARA);
  await page.getByRole("link", { name: "Escribirle a Rosa" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await revisarPantalla(page, "escribirle a quien vende");
  await page.goto(`${LAMPARA}?foto=2`);
  await expect(page.getByRole("dialog")).toBeVisible();
  await revisarPantalla(page, "fotos en grande");
  if (info.project.name !== "celular") return;
  await page.goto("/buscar?categoria=ropa&distrito=150113&filtros=1");
  await expect(page.getByRole("dialog")).toBeVisible();
  await revisarPantalla(page, "filtros");
});

async function revisarQueEntre(page: Page, letra: string, pantalla: string) {
  const sobra = await page.evaluate((tamano) => {
    document.documentElement.style.fontSize = tamano;
    // El chat y los paneles se desplazan aparte: lo que se sale ahí no ensancha la página.
    const cajas = [document.documentElement, ...document.querySelectorAll(".overflow-y-auto")];
    // Un precio largo se sale primero de su tarjeta, y recién después de la página.
    const precios = [...document.querySelectorAll(".etiqueta-precio")];
    const derecha = (elemento: Element) => elemento.getBoundingClientRect().right;
    return Math.max(
      ...cajas.map((caja) => caja.scrollWidth - caja.clientWidth),
      ...precios.map((precio) => Math.floor(derecha(precio) - derecha(precio.parentElement!))),
    );
  }, letra);
  expect.soft(sobra, pantalla).toBeLessThanOrEqual(0);
}

for (const { caso, ancho, letra } of [
  { caso: "en un celular muy angosto", ancho: 320, letra: "100%" },
  { caso: "con la letra grande", ancho: 360, letra: "130%" },
  { caso: "muy angosto y con la letra grande", ancho: 320, letra: "130%" },
]) {
  test(`${caso} nada se corta`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 640 });
    const revisarAncho = (pantalla: string) => revisarQueEntre(page, letra, pantalla);
    for (const ruta of [
      "/",
      "/ropa",
      "/buscar?categoria=vehiculos&distrito=150133&cercanos=1&min=10&max=90000",
      "/buscar?categoria=ropa&genero=mujer&tipo=vestidos&talla=m&distrito=150133",
      "/buscar?categoria=ropa&filtros=talla",
      LAMPARA,
      CASACA,
      "/perfil",
      "/u/rosaq234",
      "/privacidad",
      "/entrar",
    ]) {
      await page.goto(ruta);
      // Por etiqueta: con un panel abierto, el título deja de existir para los lectores.
      await expect(page.locator("h1")).toBeVisible();
      await revisarAncho(ruta);
    }
    await pedirCodigo(page, correoNuevo());
    await revisarAncho("código");
  });

  test(`${caso} se puede vender sin que nada se corte`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 640 });
    await crearCuenta(page, { distrito: "San Juan de Lurigancho", volver: "/vender" });
    const revisarAncho = (pantalla: string) => revisarQueEntre(page, letra, pantalla);
    const siguiente = page.getByRole("button", { name: "Siguiente" });
    await revisarAncho("sin fotos");
    await page.getByLabel("Elegir fotos del producto").setInputFiles(await fotoDeCelular());
    await expect(page.getByRole("status", { name: /foto/ })).toHaveCount(0);
    await revisarAncho("fotos");
    await siguiente.click();
    await page.getByLabel("¿Qué vendes?").fill("Impermeable");
    // El precio más largo que se puede escribir.
    await page.getByLabel("¿Cuánto pides?").fill("999998.90");
    await revisarAncho("qué es");
    await siguiente.click();
    await page.getByText("Bebé", { exact: true }).click();
    await revisarAncho("datos de la ropa");
    await page.getByText("18 a 24 meses").click();
    await siguiente.click();
    await page.getByText("Con detalles").click();
    await revisarAncho("último paso");
    await page.getByLabel("¿Qué detalle tiene?").fill("Tiene una abolladura en la puerta.");
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByRole("heading", { name: "Es tu publicación" })).toBeVisible();
    await revisarAncho("su publicación");
    for (const ruta of ["/", "/ropa"]) {
      await page.goto(ruta);
      await expect(page.getByText("S/ 999,998.90").first()).toBeVisible();
      await revisarAncho(`su tarjeta en ${ruta}`);
    }

    // Y también conversar.
    await page.goto(CASACA);
    await page.getByRole("link", { name: "Escribirle a Carla" }).click();
    await revisarAncho("escribirle a quien vende");
    await page.getByLabel("O escribe tu mensaje").fill(`Llámame al 987654321 ${"o al fijo".repeat(9)}`);
    await page.getByRole("button", { name: "Enviar" }).click();
    await expect(page.getByRole("log").getByText("Compartiste un contacto")).toBeVisible();
    await revisarAncho("conversación");
    for (const ruta of ["/mensajes", "/perfil/avisos"]) {
      await page.goto(ruta);
      await expect(page.locator("h1")).toBeVisible();
      await revisarAncho(ruta);
    }
  });
}

test("en una tableta nada se corta", async ({ page }, info) => {
  test.skip(info.project.name !== "escritorio", "basta con probarlo una vez");
  for (const width of [768, 1024]) {
    await page.setViewportSize({ width, height: 1024 });
    for (const ruta of ["/", "/ropa", "/buscar?categoria=ropa", CASACA]) {
      await page.goto(ruta);
      await expect(page.getByLabel("Cargando")).toHaveCount(0);
      await revisarQueEntre(page, "100%", `${ruta} a ${width}`);
    }
  }
});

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
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("searchbox")).toBeFocused();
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
