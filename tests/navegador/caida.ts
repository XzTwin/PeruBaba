import { expect, test } from "@playwright/test";

import { PUERTO_SUPABASE } from "../../herramientas/puertos-pruebas.mjs";
import { crearCuenta, entrarComo, fotoDeCelular } from "./ayudas";

const base = (orden: "cortar" | "devolver") =>
  fetch(`http://127.0.0.1:${PUERTO_SUPABASE}/${orden}`);

test.afterEach(() => base("devolver"));

test("si la base no responde, lo explica y se recupera sin cerrar la sesión", async ({ page }) => {
  const error = page.getByRole("heading", { name: "No pudimos cargar esto" });
  await entrarComo(page, "milagros@demo.test");
  await base("cortar");

  for (const ruta of ["/vender", "/favoritos", "/mensajes", "/bienvenida", "/perfil"]) {
    await page.goto(ruta);
    await expect(error, ruta).toBeVisible();
  }
  await page.goto("/terminos");
  await expect(page.getByRole("heading", { name: "Términos y condiciones" })).toBeVisible();

  await page.goto("/perfil");
  await expect(error).toBeVisible();
  await base("devolver");
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByRole("heading", { name: "Milagros Chávez" })).toBeVisible();
});

test("si la base no responde al guardar, no se pierde lo escrito", async ({ page }) => {
  await entrarComo(page, "renzo@demo.test", "/perfil/editar");
  await page.getByLabel("Tu nombre").fill("Renzo Nuevo");
  await base("cortar");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("No pudimos guardar.")).toBeVisible();
  await expect(page.getByLabel("Tu nombre")).toHaveValue("Renzo Nuevo");

  await base("devolver");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("heading", { name: "Renzo Nuevo" })).toBeVisible();
});

test("si la base no responde al publicar, no se pierde nada", async ({ page }) => {
  await crearCuenta(page, { volver: "/vender" });
  await page.getByLabel("Elegir fotos del producto").setInputFiles(await fotoDeCelular());
  await expect(page.getByRole("status", { name: /foto/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByLabel("¿Qué vendes?").fill("Olla arrocera");
  await page.getByLabel("¿Cuánto pides?").fill("40");
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByText("Buen estado").click();
  await base("cortar");
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("No pudimos publicar.")).toBeVisible();

  await base("devolver");
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Olla arrocera" })).toBeVisible();
});

test("si la base no responde al escribir un mensaje, no se pierde", async ({ page }) => {
  await crearCuenta(page, { volver: "/p/laptop-dem2aa4x", llegaA: "/p/laptop-dem2aa4x" });
  await page.getByRole("link", { name: "Escribirle a Luis" }).click();
  await page.getByRole("button", { name: "¿Sigue disponible?" }).click();
  await expect(page.getByRole("log").getByText("Enviado")).toBeVisible();

  await base("cortar");
  await page.getByLabel("Escribe tu mensaje", { exact: true }).fill("La quiero");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("No se envió.")).toBeVisible();
  await base("devolver");
  // El celular cerró la pestaña y la vuelve a abrir.
  await page.reload();
  await expect(page.getByRole("log").getByText("La quiero")).toBeVisible();
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByText("No se envió.")).toHaveCount(0);
  await expect(page.getByRole("log").getByText("La quiero")).toHaveCount(1);
  await expect(page.getByRole("log").getByText("Enviado")).toBeVisible();
});

test("si la base no responde, quien no tiene cuenta puede mirar", async ({ page }) => {
  await base("cortar");
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goto("/entrar");
  await page.getByLabel("Tu correo").fill("ana@demo.test");
  await page.getByRole("button", { name: "Enviarme el código" }).click();
  await expect(page.getByText("No pudimos conectarnos.")).toBeVisible();
  await expect(page.getByLabel("Tu correo")).toHaveValue("ana@demo.test");
});
