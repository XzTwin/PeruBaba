import type { Page } from "@playwright/test";
import sharp from "sharp";

import { crearCuenta, expect, fotoDeCelular, quieta, test } from "./ayudas";

const elegirFotos = async (page: Page, cuantas: number) =>
  page
    .getByLabel("Elegir fotos del producto")
    .setInputFiles(await Promise.all(Array.from({ length: cuantas }, (_, i) => fotoDeCelular(i))));

const fotos = (page: Page) => page.getByRole("list", { name: "Tus fotos" }).locator("img");
const siguiente = (page: Page) => page.getByRole("button", { name: "Siguiente" }).click();
const paso = (page: Page, titulo: string) =>
  expect(page.getByRole("heading", { level: 1, name: titulo })).toBeVisible();

/** Qué foto está en cada lugar, para comprobar el orden. */
const orden = (page: Page) =>
  fotos(page).evaluateAll((imagenes) => imagenes.map((una) => (una as HTMLImageElement).src));

test("publica en tres pasos y queda a la venta", async ({ page, request }) => {
  await crearCuenta(page, { nombre: "Marisol Vende", distrito: "Barranco", volver: "/vender" });

  await paso(page, "Empieza por las fotos");
  await elegirFotos(page, 2);
  await expect(fotos(page)).toHaveCount(2);
  await siguiente(page);

  await paso(page, "Cuenta qué es");
  await page.getByLabel("¿Qué vendes?").fill("Bicicleta de paseo celeste");
  await expect(page.getByRole("radio", { name: "Deportes" })).toBeChecked();
  await page.getByLabel("¿Qué vendes?").press("Enter");
  await expect(page.getByLabel("¿Cuánto pides?")).toBeFocused();
  await page.getByLabel("¿Cuánto pides?").fill("1.250,50");
  await expect(page.getByText("S/ 1,250.50")).toBeVisible();
  await siguiente(page);

  await paso(page, "Último paso");
  await page.getByText("Con detalles").click();
  await page.getByLabel("¿Qué detalle tiene?").fill("Un rayón en el marco.");
  await page.getByLabel("Algo más que quieras contar").fill("La usé un año.\nVa con candado.");
  await expect(page.getByText("Saldrá en Barranco")).toBeVisible();
  await page.getByRole("button", { name: "Publicar" }).click();

  await expect(page).toHaveURL(/\/p\/bicicleta-de-paseo-celeste-\w{8}$/);
  await expect(page.getByText("¡Listo! Ya está a la venta")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bicicleta de paseo celeste");
  const ficha = page.getByRole("article");
  await expect(ficha.getByText("Un rayón en el marco.")).toBeVisible();
  await expect(ficha.getByText("Va con candado.")).toBeVisible();
  await expect(page.getByText("Barranco · Publicado hoy")).toBeVisible();

  // La foto sube liviana y sin decir dónde vive quien la tomó.
  const grande = await page
    .getByRole("img", { name: "Bicicleta de paseo celeste", exact: true })
    .getAttribute("src");
  const archivo = await (await request.get(grande!)).body();
  const datos = await sharp(archivo).metadata();
  expect(datos).toMatchObject({ format: "jpeg", width: 1280, height: 960 });
  expect(datos.exif).toBeUndefined();
  expect(archivo.byteLength).toBeLessThan(300_000);

  // Ya se encuentra, y su perfil la muestra.
  await page.goto("/buscar?q=bicicleta+de+paseo+celeste&orden=recientes");
  await expect(page.getByRole("link", { name: "Bicicleta de paseo celeste" }).first()).toBeVisible();
  await page.goto("/perfil");
  await expect(page.getByRole("link", { name: "Bicicleta de paseo celeste" })).toBeVisible();

  // Al volver a vender, empieza de cero.
  await page.goto("/vender");
  await paso(page, "Empieza por las fotos");
  await expect(page.getByRole("button", { name: "Elegir fotos" })).toBeVisible();
  await expect(page.getByText("Seguimos donde te quedaste.")).toHaveCount(0);
});

test("en cada paso dice lo que falta", async ({ page }) => {
  await crearCuenta(page, { volver: "/vender" });
  await siguiente(page);
  await expect(page.getByText("Agrega al menos una foto.")).toBeVisible();
  await elegirFotos(page, 1);
  await expect(page.getByText("Agrega al menos una foto.")).toHaveCount(0);
  await siguiente(page);

  await siguiente(page);
  await expect(page.getByLabel("¿Qué vendes?")).toBeFocused();
  await expect(page.getByLabel("¿Qué vendes?")).toHaveAccessibleDescription(/Escribe qué vendes/);
  await expect(page.getByLabel("¿Cuánto pides?")).toHaveAccessibleDescription(/en números/);
  await page.getByLabel("¿Qué vendes?").fill("Zzz raro 987654321");
  await page.getByLabel("¿Cuánto pides?").fill("barato");
  await siguiente(page);
  await expect(page.getByText("Escribe el precio en números.")).toBeVisible();
  await page.getByLabel("¿Cuánto pides?").fill("20");
  await page.getByLabel("¿Qué vendes?").fill("Zzz raro");
  await siguiente(page);
  await expect(page.getByText("Elige una categoría.")).toBeVisible();
  await page.getByText("Otros", { exact: true }).click();
  await siguiente(page);

  await paso(page, "Último paso");
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Elige en qué estado está.")).toBeVisible();
  await page.getByText("Con detalles").click();
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Cuenta qué detalle tiene.")).toBeVisible();
  await expect(page.getByLabel("¿Qué detalle tiene?")).toBeFocused();
});

test("si lo deja a medias, después sigue donde se quedó", async ({ page }) => {
  await crearCuenta(page, { volver: "/vender" });
  await elegirFotos(page, 2);
  await expect(page.getByRole("status", { name: /foto/ })).toHaveCount(0);
  await siguiente(page);
  await page.getByLabel("¿Qué vendes?").fill("Mesa plegable");
  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByText("Guardamos tu avance")).toBeVisible();

  // Como si cerrara la app y volviera otro día.
  await page.goto("/vender");
  await expect(page.getByText("Seguimos donde te quedaste.")).toBeVisible();
  await expect(fotos(page)).toHaveCount(2);
  await siguiente(page);
  await expect(page.getByLabel("¿Qué vendes?")).toHaveValue("Mesa plegable");
  await expect(page.getByRole("radio", { name: "Muebles" })).toBeChecked();

  await page.goBack();
  await page.getByRole("button", { name: "Empezar de nuevo" }).click();
  await expect(page.getByRole("button", { name: "Elegir fotos" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Elegir fotos" })).toBeVisible();
  await expect(page.getByText("Seguimos donde te quedaste.")).toHaveCount(0);
});

test("el botón atrás del celular vuelve un paso, no pierde nada", async ({ page }) => {
  await crearCuenta(page, { volver: "/vender" });
  await elegirFotos(page, 1);
  await siguiente(page);
  await page.getByLabel("¿Qué vendes?").fill("Silla de comedor");
  await page.getByLabel("¿Cuánto pides?").fill("45");
  await siguiente(page);
  await paso(page, "Último paso");

  await page.goBack();
  await paso(page, "Cuenta qué es");
  await expect(page.getByLabel("¿Qué vendes?")).toHaveValue("Silla de comedor");
  // La flecha de la pantalla hace lo mismo.
  await page.getByRole("button", { name: "Volver" }).click();
  await paso(page, "Empieza por las fotos");
  await expect(fotos(page)).toHaveCount(1);
  await siguiente(page);
  await expect(page.getByLabel("¿Cuánto pides?")).toHaveValue("45");
});

test("las fotos se ordenan con un toque, con el teclado y arrastrando", async ({ page }, info) => {
  await crearCuenta(page, { volver: "/vender" });
  await elegirFotos(page, 4);
  await expect(page.getByRole("status", { name: /foto/ })).toHaveCount(0);
  const [a, b, c, d] = await orden(page);

  await page.getByRole("button", { name: /^Foto 3 de 4/ }).click();
  expect(await orden(page)).toEqual([c, a, b, d]);

  await page.getByRole("button", { name: /^Foto 2 de 4/ }).focus();
  await page.keyboard.press("ArrowRight");
  expect(await orden(page)).toEqual([c, b, a, d]);

  // Arrastrar: la primera al lugar de la tercera. En el celular, manteniéndola apretada.
  await quieta(page);
  const centro = async (nombre: RegExp) => {
    const caja = (await page.getByRole("button", { name: nombre }).boundingBox())!;
    return { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 };
  };
  const [desde, hasta] = [await centro(/^Portada/), await centro(/^Foto 3 de 4/)];
  if (info.project.name === "celular") {
    const sesion = await page.context().newCDPSession(page);
    const tocar = (type: string, punto?: { x: number; y: number }) =>
      sesion.send("Input.dispatchTouchEvent", {
        type: type as "touchStart",
        touchPoints: punto ? [punto] : [],
      });
    await tocar("touchStart", desde);
    await page.waitForTimeout(350);
    for (let i = 1; i <= 8; i++) {
      await tocar("touchMove", { x: desde.x + ((hasta.x - desde.x) * i) / 8, y: desde.y });
    }
    await tocar("touchEnd");
  } else {
    await page.mouse.move(desde.x, desde.y);
    await page.mouse.down();
    await page.mouse.move(hasta.x, hasta.y, { steps: 8 });
    await page.mouse.up();
  }
  expect(await orden(page)).toEqual([b, a, c, d]);

  await page.getByRole("button", { name: "Quitar foto 2" }).click();
  expect(await orden(page)).toEqual([b, c, d]);
});

test("explica si una foto no se puede abrir y si son demasiadas", async ({ page }) => {
  await crearCuenta(page, { volver: "/vender" });
  await page.getByLabel("Elegir fotos del producto").setInputFiles([
    { name: "rota.jpg", mimeType: "image/jpeg", buffer: Buffer.from("esto no es una foto") },
    await fotoDeCelular(),
  ]);
  await expect(page.getByText("No pudimos abrir una foto.")).toBeVisible();
  await expect(fotos(page)).toHaveCount(1);

  await elegirFotos(page, 9);
  await expect(page.getByText("Entran hasta 8 fotos.")).toBeVisible();
  await expect(fotos(page)).toHaveCount(8);
  await expect(page.getByRole("button", { name: "Agregar" })).toHaveCount(0);
});

test("sin internet no pierde nada y publica cuando vuelve", async ({ page, context }) => {
  await crearCuenta(page, { volver: "/vender" });
  await context.setOffline(true);
  await elegirFotos(page, 1);
  await expect(page.getByRole("button", { name: "No subió. Reintentar" })).toBeVisible();
  await siguiente(page);
  await page.getByLabel("¿Qué vendes?").fill("Lámpara azul");
  await page.getByLabel("¿Cuánto pides?").fill("35");
  await siguiente(page);
  await page.getByText("Buen estado").click();
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("No pudimos publicar. Revisa tu internet")).toBeVisible();

  await context.setOffline(false);
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page).toHaveURL(/\/p\/lampara-azul-\w{8}$/);
});

test("al cambiar de distrito desde el último paso, vuelve a donde estaba", async ({ page }) => {
  await crearCuenta(page, { distrito: "Lince", volver: "/vender" });
  await elegirFotos(page, 1);
  await siguiente(page);
  await page.getByLabel("¿Qué vendes?").fill("Parlante chico");
  await page.getByLabel("¿Cuánto pides?").fill("50");
  await siguiente(page);
  await page.getByRole("link", { name: "Cambiar" }).click();
  await page.getByLabel("Tu distrito").selectOption({ label: "Comas" });
  await page.getByRole("button", { name: "Guardar cambios" }).click();

  await paso(page, "Último paso");
  await expect(page.getByText("Saldrá en Comas")).toBeVisible();
});
