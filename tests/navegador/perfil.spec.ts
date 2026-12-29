import { readFileSync } from "node:fs";

import { crearCuenta, expect, test } from "./ayudas";

const FOTO = "public/icono-512.png";
const WHATSAPP = "WhatsApp/2.23.20.0 A";

test("cambia su nombre, su distrito y su foto, y los demás lo ven", async ({ page, browser }, info) => {
  await crearCuenta(page, { nombre: "Nombre Antiguo" });
  await page.getByRole("link", { name: "Editar", exact: true }).click();

  await page.getByLabel("Tu nombre").fill("  Nombre   Nuevo ");
  await page.getByLabel("Tu distrito").selectOption({ label: "Ventanilla" });
  await page.getByLabel("Elegir foto de perfil").setInputFiles(FOTO);
  await expect(page.getByRole("img", { name: "Foto de" })).toBeVisible();
  await page.getByRole("button", { name: "Guardar cambios" }).click();

  await expect(page).toHaveURL("/perfil");
  await expect(page.getByText("Cambios guardados")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Nombre Nuevo" })).toBeVisible();
  await expect(page.getByText("Ventanilla, Callao")).toBeVisible();

  const foto = page.getByRole("main").getByRole("img", { name: "Foto de Nombre Nuevo" });
  const url = (await foto.getAttribute("src"))!;
  const archivo = await page.request.get(url);
  expect(archivo.headers()["content-type"]).toBe("image/webp");
  expect((await archivo.body()).byteLength).toBeLessThan(60_000);

  // Otra persona, sin cuenta, ve los mismos datos.
  const enlace = await page.getByRole("link", { name: "Ver mi perfil público" }).getAttribute("href");
  const visitante = await browser.newContext({ baseURL: info.project.use.baseURL });
  const suPagina = await visitante.newPage();
  await suPagina.goto(enlace!);
  await expect(suPagina.getByRole("heading", { level: 1, name: "Nombre Nuevo" })).toBeVisible();
  await expect(suPagina.getByRole("img", { name: "Foto de Nombre Nuevo" })).toBeVisible();
  await expect(suPagina.getByText("Así ven tu perfil los demás.")).toHaveCount(0);

  // Quita la foto: desaparece del perfil y también el archivo.
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await page.getByRole("button", { name: "Quitar" }).click();
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page).toHaveURL("/perfil");
  // Solo en el perfil: en computadora, la barra de arriba también muestra las iniciales.
  const suPerfil = page.getByRole("main");
  await expect(suPerfil.getByText("NN", { exact: true }).filter({ visible: true })).toBeVisible();
  expect((await page.request.get(url)).ok()).toBe(false);
  await suPagina.reload();
  await expect(suPagina.getByRole("main").getByText("NN")).toBeVisible();
  await visitante.close();
});

test("no guarda un nombre con teléfono y explica por qué", async ({ page }) => {
  await crearCuenta(page);
  await page.goto("/perfil/editar");
  await page.getByLabel("Tu nombre").fill("Marisol 987654321");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Escribe solo tu nombre, sin números ni enlaces.")).toBeVisible();
  await expect(page).toHaveURL("/perfil/editar");
});

test("avisa si el archivo elegido no es una foto", async ({ page }) => {
  await crearCuenta(page);
  await page.goto("/perfil/editar");
  await expect(page.getByRole("button", { name: "Poner una foto" })).toBeEnabled();
  await page.getByLabel("Elegir foto de perfil").setInputFiles({
    name: "foto.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("esto no es una foto"),
  });
  await expect(page.getByText("No pudimos abrir esa foto.")).toBeVisible();
});

test("puede guardar sin cambiar nada y volver a editar", async ({ page }) => {
  await crearCuenta(page);
  for (const vez of ["primera", "segunda"]) {
    await page.getByRole("link", { name: "Editar", exact: true }).click();
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page, vez).toHaveURL("/perfil");
  }
});

test("el perfil público muestra lo que da confianza y nada privado", async ({ page }) => {
  await page.goto("/u/rosaq234");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Rosa Quispe" })).toBeVisible();
  await expect(main.getByText("Verificado")).toBeVisible();
  await expect(main.getByText("4.9 de 5, 23 reseñas")).toBeAttached();
  await expect(main.getByText("Los Olivos, Lima")).toBeVisible();
  await expect(main.getByText("Suele responder en minutos")).toBeVisible();
  await expect(main.getByText("desde marzo de 2026")).toBeVisible();
  await expect(main.getByRole("link", { name: "Lámpara de mesa azul" })).toBeVisible();
  expect(await page.content()).not.toContain("rosa@demo.test");
});

test("abren todos los perfiles de ejemplo", async ({ page }) => {
  const personas = readFileSync("supabase/seed.sql", "utf8").matchAll(
    /@demo\.test', +'(\w{8})', +'([^']+)'/g,
  );
  let total = 0;
  for (const [, codigo, nombre] of personas) {
    await page.goto(`/u/${codigo}`);
    await expect(page.getByRole("heading", { level: 1, name: nombre })).toBeVisible();
    total++;
  }
  expect(total).toBe(11);
});

test("un perfil que no existe se explica", async ({ page }) => {
  for (const codigo of ["zzzzzzzz", "no-existe"]) {
    await page.goto(`/u/${codigo}`);
    await expect(page.getByRole("heading", { name: "No encontramos este perfil" })).toBeVisible();
  }
});

test("al compartir un perfil por WhatsApp se ve bien", async ({ request, baseURL }) => {
  const respuesta = await request.get("/u/rosaq234", { headers: { "user-agent": WHATSAPP } });
  const cabeza = (await respuesta.text()).split("</head>")[0];
  expect(cabeza).toContain('property="og:title" content="Rosa Quispe en ');
  expect(cabeza).toContain('content="Los Olivos · 4.9 ★ (23) · Identidad verificada"');
  expect(cabeza).toContain(`property="og:url" content="${baseURL}/u/rosaq234"`);
  expect(cabeza).toContain('name="robots" content="noindex"');

  const imagen = cabeza.match(/property="og:image" content="([^"]+)"/)![1];
  const archivo = await request.get(imagen);
  expect(archivo.headers()["content-type"]).toBe("image/jpeg");
  // WhatsApp no muestra imágenes pesadas.
  expect((await archivo.body()).byteLength).toBeLessThan(300_000);
});
