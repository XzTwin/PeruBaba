// Lo que hace un administrador, y cómo se entera la persona a la que le toca.
import type { Page } from "@playwright/test";

import {
  crearCuenta,
  expect,
  fotoDeCelular,
  limpiar,
  nombrarAdministrador,
  nombreUnico,
  nuevoAdministrador,
  otraPersona,
  publicarAlgo,
  test,
  ultimoCorreo,
} from "./ayudas";
import { revisarPantalla } from "./revisar";

const tocar = (page: Page, nombre: string) => page.getByRole("button", { name: nombre }).click();
/** Next.js guarda oculta la página anterior: solo vale lo que se ve. */
const seVe = (page: Page, texto: string) =>
  expect(page.getByText(texto, { exact: true }).filter({ visible: true })).toBeVisible();

async function enviarDni(page: Page) {
  await page.goto("/perfil");
  await page.getByRole("link", { name: "Verificar mi identidad" }).click();
  await page.getByLabel("Elegir la foto de tu DNI").setInputFiles(await fotoDeCelular());
  await tocar(page, "Sí, enviar mi DNI");
  await expect(page.getByRole("heading", { name: "Estamos revisando tu DNI" })).toBeVisible();
}

/** Deja para después las de otras pruebas hasta llegar a la suya. */
async function buscarVerificacion(admin: Page, nombre: string) {
  await admin.goto("/admin/verificaciones");
  const suya = admin.getByRole("heading", { level: 2, name: nombre });
  await expect(async () => {
    if (!(await suya.isVisible())) {
      await admin.getByRole("link", { name: "Dejarla para después y ver otra" }).click();
    }
    await expect(suya).toBeVisible({ timeout: 2_000 });
  }).toPass();
}

test("el sello Verificado: envía su DNI, lo revisan y se ve en su perfil", async ({ page, browser, request }, info) => {
  test.slow();
  const [elena, otra] = [nombreUnico("Elena"), nombreUnico("Lucía")];
  const dni = String(Math.floor(10_000_000 + Math.random() * 89_999_999));
  const correo = await crearCuenta(page, { nombre: elena });
  const [admin, { page: segunda }] = await Promise.all([
    nuevoAdministrador(browser, info),
    otraPersona(browser, info, otra, "/perfil"),
  ]);
  await enviarDni(page);
  await page.goto("/perfil/editar");
  await expect(page.getByText("No se puede cambiar mientras revisamos tu DNI.")).toBeVisible();
  await expect(page.getByLabel("Tu nombre")).not.toBeEditable();

  await buscarVerificacion(admin, elena);
  const foto = admin.getByRole("img", { name: `DNI de ${elena}` });
  await expect.poll(() => foto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1600);
  const enlace = (await foto.getAttribute("src"))!;
  await admin.getByLabel("Número de DNI que ves en la foto").fill("123");
  await tocar(admin, "Todo coincide: dar el sello");
  await expect(admin.getByText("Escribe los 8 números del DNI.")).toBeVisible();
  await revisarPantalla(admin, "revisar un DNI");
  await admin.getByLabel("Número de DNI que ves en la foto").fill(dni);
  await tocar(admin, "Todo coincide: dar el sello");
  await expect(admin.getByText("ya tiene el sello. Borramos la foto.")).toBeVisible();
  // La foto ya no existe, ni con el enlace que la abría.
  expect((await request.get(enlace)).ok()).toBe(false);

  await page.goto("/perfil");
  await seVe(page, "Verificado");
  await expect(page.getByRole("link", { name: "Verificar mi identidad" })).toHaveCount(0);
  await page.getByRole("link", { name: "Ver mi perfil público" }).click();
  await expect(page.getByText("Así ven tu perfil los demás.")).toBeVisible();
  await seVe(page, "Verificado");
  expect((await ultimoCorreo(correo, /sello Verificado/)).html).toContain("Borramos la foto de tu DNI.");

  // El mismo DNI no verifica otra cuenta. Se le dice por qué y puede intentar de nuevo.
  await enviarDni(segunda);
  await buscarVerificacion(admin, otra);
  await admin.getByLabel("Número de DNI que ves en la foto").fill(dni);
  await tocar(admin, "Todo coincide: dar el sello");
  await expect(admin.getByText("Ese DNI ya verificó otra cuenta, o es de una cuenta suspendida.")).toBeVisible();
  await admin.getByLabel("Si no pasa, ¿por qué?").selectOption("El nombre no coincide");
  await tocar(admin, "No dar el sello");
  await expect(admin.getByText("Le avisamos a Lucía. Borramos la foto.")).toBeVisible();
  await segunda.goto("/perfil");
  await segunda.getByRole("link", { name: /Verificar mi identidad.*Intenta otra vez/ }).click();
  await expect(segunda.getByText("El nombre de tu cuenta no coincide con el de tu DNI.")).toBeVisible();
  await expect(segunda.getByRole("button", { name: "Tomar o elegir la foto" })).toBeVisible();
  await revisarPantalla(segunda, "no pudimos verificarla");
  await Promise.all([admin.context().close(), segunda.context().close()]);
});

test("retirar una publicación reportada, y deshacerlo", async ({ page: vende, browser }, info) => {
  test.slow();
  const titulo = `Olla ${nombreUnico("arrocera")}`;
  const correo = await crearCuenta(vende, { nombre: "Norma Vende", volver: "/vender" });
  const ruta = await publicarAlgo(vende, titulo);
  const [admin, { page: avisa }] = await Promise.all([
    nuevoAdministrador(browser, info),
    otraPersona(browser, info, "Pedro Avisa", ruta),
  ]);
  await tocar(avisa, "Reportar esta publicación");
  await avisa.getByText("Es algo prohibido").click();
  await tocar(avisa, "Enviar reporte");
  await tocar(avisa, "Listo");

  await admin.goto("/admin/reportes");
  await expect(admin.getByRole("link", { name: titulo })).toBeVisible();
  await revisarPantalla(admin, "todos los reportes");
  await admin.getByRole("link", { name: titulo }).click();
  await expect(admin.getByRole("link", { name: "Pedro Avisa" })).toBeVisible();
  await admin.getByText("Retirar la publicación").first().click();
  await tocar(admin, "Retirar la publicación");
  await expect(admin.getByText("Escribe por qué: es lo que va a leer esa persona.")).toBeVisible();
  await revisarPantalla(admin, "un reporte");
  await admin.getByLabel("¿Por qué?").fill("No se pueden vender copias.");
  await tocar(admin, "Retirar la publicación");
  await seVe(admin, "Se retiró la publicación");

  await avisa.goto(ruta);
  await expect(avisa.getByRole("heading", { name: "Esta publicación ya no está" })).toBeVisible();
  await vende.goto(ruta);
  await expect(vende.getByRole("heading", { name: "La retiramos" })).toBeVisible();
  await expect(vende.getByText("No se pueden vender copias.")).toBeVisible();
  await revisarPantalla(vende, "su publicación retirada");
  await expect(vende.getByRole("button", { name: "Volver a ponerla a la venta" })).toHaveCount(0);
  const { html } = await ultimoCorreo(correo, /Retiramos una de tus publicaciones/);
  expect(html).toContain("No se pueden vender copias.");
  expect(html).not.toContain("Pedro");

  await tocar(admin, "Nos equivocamos: deshacer");
  await seVe(admin, "No hizo falta hacer nada");
  await avisa.goto(ruta);
  await expect(avisa.getByRole("heading", { level: 1, name: titulo })).toBeVisible();
  await Promise.all([admin.context().close(), avisa.context().close()]);
});

test("suspender a una persona, y deshacerlo", async ({ page: vende, browser }, info) => {
  test.slow();
  const norma = nombreUnico("Norma");
  await crearCuenta(vende, { nombre: norma, volver: "/vender" });
  const ruta = await publicarAlgo(vende, "Ventilador de pie");
  const [admin, { page: avisa }] = await Promise.all([
    nuevoAdministrador(browser, info),
    otraPersona(browser, info, "Pedro Avisa", ruta),
  ]);
  await avisa.getByRole("link", { name: norma }).first().click();
  await avisa.waitForURL("**/u/**");
  const perfil = avisa.url();
  await tocar(avisa, "Más opciones");
  await tocar(avisa, "Reportar a Norma");
  await avisa.getByText("Estafa o intenta estafar").click();
  await tocar(avisa, "Enviar reporte");
  await expect(avisa.getByRole("heading", { name: "Gracias por avisarnos" })).toBeVisible();

  await admin.goto("/admin/reportes");
  await admin.getByRole("link", { name: norma }).click();
  await admin.getByText("Suspender a Norma").first().click();
  await admin.getByLabel("¿Por qué?").fill("Cobró y no entregó.");
  await tocar(admin, "Suspender a Norma");
  await seVe(admin, "Se suspendió la cuenta");

  await vende.goto("/perfil");
  await expect(vende.getByRole("heading", { name: "Suspendimos tu cuenta" })).toBeVisible();
  await expect(vende.getByText("Cobró y no entregó.")).toBeVisible();
  await revisarPantalla(vende, "su cuenta suspendida");
  // No la dejan llenar todo para recién decirle que no puede.
  await vende.goto("/vender");
  await expect(vende.getByRole("heading", { name: "Suspendimos tu cuenta" })).toBeVisible();
  await expect(vende).toHaveURL("/perfil");
  await avisa.goto(perfil);
  await expect(avisa.getByText("No le pagues ni le entregues nada.")).toBeVisible();
  await revisarPantalla(avisa, "la cuenta suspendida de otra persona");
  await avisa.goto(ruta);
  await expect(avisa.getByRole("heading", { name: "Esta publicación ya no está" })).toBeVisible();

  await tocar(admin, "Nos equivocamos: deshacer");
  await seVe(admin, "No hizo falta hacer nada");
  await vende.goto("/perfil");
  await expect(vende.getByRole("heading", { level: 1, name: norma })).toBeVisible();
  await expect(vende.getByText("Suspendimos tu cuenta")).toHaveCount(0);
  // Lo que vendía quedó en pausa: decide qué vuelve.
  await vende.goto(ruta);
  await tocar(vende, "Volver a ponerla a la venta");
  await expect(vende.getByRole("heading", { name: "Es tu publicación" })).toBeVisible();
  await Promise.all([admin.context().close(), avisa.context().close()]);
});

test("el panel no existe para los demás", async ({ page }) => {
  await page.goto("/admin/reportes");
  await expect(page).toHaveURL(/\/entrar\?/);
  await crearCuenta(page);
  await expect(page.getByRole("link", { name: "Administrar" })).toHaveCount(0);
  for (const ruta of ["", "/verificaciones", "/reportes", "/reclamos"]) {
    await page.goto(`/admin${ruta}`);
    await expect(page.getByRole("heading", { name: "No encontramos esta página" })).toBeVisible();
  }
});

test("cada día les llega un correo con lo que falta revisar", async ({ page, request }) => {
  expect((await request.post("/api/limpieza")).status()).toBe(401);
  const correo = await crearCuenta(page, { nombre: "Marta Madruga" });
  await nombrarAdministrador(correo);
  const { archivos, copias, pendientes } = await limpiar();
  expect([archivos, copias]).toEqual([0, 0]);
  expect(pendientes).toBeGreaterThan(0);
  const { subject, html } = await ultimoCorreo(correo, /por revisar$/);
  expect(subject).toBe(`Hay ${pendientes} cosas por revisar`);
  expect(html).toContain("Hola, Marta.");
  expect(html).toContain("/admin");
});
