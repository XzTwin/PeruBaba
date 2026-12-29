import type { Page } from "@playwright/test";

import {
  chat,
  codigoDe,
  correoNuevo,
  crearCuenta,
  escribirCodigo,
  expect,
  otraPersona,
  pedirCodigo,
  preguntar,
  publicarAlgo,
  test,
} from "./ayudas";
import { revisarPantalla } from "./revisar";

const TELEVISOR = "/p/televisor-de-43-pulgadas-dem2a2bx";

const tocar = (page: Page, nombre: string) => page.getByRole("button", { name: nombre }).click();

async function escribir(page: Page, texto: string) {
  await page.getByLabel("Escribe tu mensaje", { exact: true }).fill(texto);
  await tocar(page, "Enviar");
}

test("reportar un chat, bloquear y desbloquear", async ({ page: vende, browser }, info) => {
  test.slow();
  await crearCuenta(vende, { nombre: "Norma Alerta", volver: "/vender" });
  const ruta = await publicarAlgo(vende, "Olla arrocera");
  const { page: compra } = await otraPersona(browser, info, "Pedro Insiste", ruta);
  await preguntar(compra, "Norma");
  await escribir(compra, "Paga aquí primero: pagos-al-toque.example");

  await vende.goto(new URL(compra.url()).pathname);
  await tocar(vende, "Más opciones");
  await tocar(vende, "Reportar a Pedro");
  await expect(vende.getByText("Se envía una copia de los últimos 30 mensajes")).toBeVisible();
  await tocar(vende, "Enviar reporte");
  await expect(vende.getByText("Elige un motivo.")).toBeVisible();
  await vende.getByText("Otra cosa").click();
  await tocar(vende, "Enviar reporte");
  await expect(vende.getByText("Cuéntanos qué pasó.")).toBeVisible();
  await revisarPantalla(vende, "reportar un chat");
  await vende.getByText("Me quiere estafar").click();
  await tocar(vende, "Enviar reporte");
  await expect(vende.getByRole("heading", { name: "Gracias por avisarnos" })).toBeVisible();
  await revisarPantalla(vende, "ya lo reportó");

  await tocar(vende, "Bloquear a Pedro");
  await expect(vende.getByText("Bloqueaste a Pedro. No pueden escribirse.")).toBeVisible();
  await revisarPantalla(vende, "chat con alguien bloqueado");
  await expect(vende.getByLabel("Escribe tu mensaje", { exact: true })).toHaveCount(0);
  // Pedro no se entera de quién bloqueó a quién, pero su mensaje no sale.
  await escribir(compra, "¿Hola?");
  await expect(chat(compra).getByText("Ya no puedes escribirle a esta persona.")).toBeVisible();
  await expect(chat(vende).getByText("¿Hola?")).toHaveCount(0);

  await tocar(vende, "Desbloquear");
  await escribir(vende, "Ya lo aclaramos");
  await expect(chat(compra).getByText("Ya lo aclaramos")).toBeVisible();
  await compra.context().close();
});

test("sin cuenta: para reportar entra y vuelve a lo que quería hacer", async ({ page }) => {
  await page.goto(TELEVISOR);
  await tocar(page, "Reportar esta publicación");
  await expect(page.getByRole("heading", { name: "Entra para reportarlo" })).toBeVisible();
  const correo = correoNuevo();
  await pedirCodigo(page, correo);
  await escribirCodigo(page, await codigoDe(correo));
  await page.getByLabel("Tu nombre").fill("Marisol Avisa");
  await page.getByLabel("Tu distrito").selectOption({ label: "Lince" });
  await tocar(page, "Crear mi cuenta");

  await expect(page.getByRole("dialog", { name: "¿Qué pasa con esta publicación?" })).toBeVisible();
  await page.getByText("Las fotos o los datos son falsos").click();
  await page.getByLabel("Cuéntanos más, si quieres").fill("La foto es de otra tienda.");
  await tocar(page, "Enviar reporte");
  await expect(page.getByRole("heading", { name: "Gracias por avisarnos" })).toBeVisible();
  await tocar(page, "Listo");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(TELEVISOR);

  // A quien vende se le puede bloquear desde su perfil.
  await page.getByRole("link", { name: /Luis Huamán/ }).first().click();
  await tocar(page, "Más opciones");
  await tocar(page, "Bloquear a Luis");
  await revisarPantalla(page, "confirmar que bloquea");
  await tocar(page, "Sí, bloquear");
  await expect(page.getByText("Bloqueaste a Luis")).toBeVisible();
  await tocar(page, "Más opciones");
  await expect(page.getByRole("button", { name: "Desbloquear a Luis" })).toBeVisible();

  // Y todos los que bloqueó están en su perfil.
  await page.goto("/perfil");
  await page.getByRole("link", { name: "Personas bloqueadas" }).click();
  await expect(page.getByRole("button", { name: "Desbloquear a Luis Huamán" })).toBeVisible();
  await revisarPantalla(page, "personas bloqueadas");
  await tocar(page, "Desbloquear a Luis Huamán");
  await expect(page.getByRole("heading", { name: "No tienes a nadie bloqueado" })).toBeVisible();
  await page.goto("/perfil");
  await expect(page.getByRole("link", { name: "Borrar mi cuenta" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Personas bloqueadas" })).toHaveCount(0);
});

test("sin internet, reportar no se queda a medias: lo dice y se puede reintentar", async ({ page, context }) => {
  await crearCuenta(page, { volver: TELEVISOR });
  await expect(page.getByRole("button", { name: "Reportar esta publicación" })).toBeVisible();
  await context.setOffline(true);
  await tocar(page, "Reportar esta publicación");
  await expect(page.getByRole("dialog", { name: "No se pudo abrir" })).toBeVisible();
  await revisarPantalla(page, "reportar sin internet");
  await context.setOffline(false);
  await tocar(page, "Intentar otra vez");
  await expect(page.getByRole("dialog", { name: "¿Qué pasa con esta publicación?" })).toBeVisible();
});

test("en lo propio no hay nada que reportar", async ({ page }) => {
  await crearCuenta(page, { nombre: "Norma Sola", volver: "/vender" });
  await publicarAlgo(page, "Lámpara de pie");
  await expect(page.getByRole("button", { name: "Reportar esta publicación" })).toHaveCount(0);
  await page.goto("/perfil");
  await page.getByRole("link", { name: "Ver mi perfil público" }).click();
  await expect(page.getByText("Así ven tu perfil los demás.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Más opciones" })).toHaveCount(0);
});
