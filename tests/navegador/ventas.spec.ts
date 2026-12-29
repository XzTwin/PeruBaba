import type { Locator, Page } from "@playwright/test";

import { chat, crearCuenta, expect, otraPersona, preguntar, publicarAlgo, test } from "./ayudas";
import { revisarPantalla } from "./revisar";

const tocar = (page: Page | Locator, nombre: string) =>
  page.getByRole("button", { name: nombre }).click();

/** El panel que se abre encima. Su botón se llama igual que el que lo abre. */
const elegirComprador = (page: Page) =>
  page.getByRole("dialog", { name: "¿A quién se lo vendiste?" });

/** Elige las estrellas y publica la reseña que ya está abierta. */
async function resenar(page: Page, estrellas: string, texto: string) {
  // El texto es para el lector de pantalla: lo que se toca es la estrella.
  await page.locator("label").filter({ hasText: estrellas }).click();
  await page.getByLabel("Cuéntalo, si quieres").fill(texto);
  await tocar(page, "Publicar reseña");
}

test("la compra se confirma, los dos se reseñan y se ve en sus perfiles", async ({ page: vende, browser }, info) => {
  test.slow();
  await crearCuenta(vende, { nombre: "Norma Vende", volver: "/vender" });
  const ruta = await publicarAlgo(vende, "Olla arrocera");
  const { page: compra } = await otraPersona(browser, info, "Pedro Compra", ruta);
  await preguntar(compra, "Norma");
  const conversacion = new URL(compra.url()).pathname;

  // La marca desde el chat: Pedro ya viene elegido.
  await vende.goto(conversacion);
  await tocar(vende, "Ya se vendió");
  await tocar(vende, "Marcar como vendida");
  const elegir = elegirComprador(vende);
  await expect(elegir.getByRole("radio", { name: /Pedro Compra/ })).toBeChecked();
  await revisarPantalla(vende, "a quién se lo vendió");
  await tocar(elegir, "Marcar como vendida");
  await expect(vende.getByText("Le pedimos a Pedro que lo confirme.")).toBeVisible();
  await expect(vende.getByRole("link", { name: /Olla arrocera.*Vendido/ }).first()).toBeVisible();

  // A Pedro le aparece sin recargar. Se equivoca, y todavía puede corregirlo.
  await expect(compra.getByRole("button", { name: "No fui yo" })).toBeVisible();
  await revisarPantalla(compra, "confirmar la compra en el chat");
  await tocar(compra, "No fui yo");
  await expect(vende.getByText("Pedro dice que no lo compró.")).toBeVisible();
  await expect(vende.getByRole("button", { name: "Dejar reseña" })).toHaveCount(0);
  await expect(compra.getByText("¿Te equivocaste?")).toBeVisible();
  await tocar(compra, "Sí, lo compré");
  await expect(chat(vende).getByText("Sí, lo compré")).toBeVisible();

  await tocar(vende, "Dejar reseña");
  await tocar(vende, "Publicar reseña");
  await expect(vende.getByText("Elige de 1 a 5 estrellas.")).toBeVisible();
  await revisarPantalla(vende, "dejar una reseña");
  await resenar(vende, "5 de 5: Muy bien", "Me llamó del 987 654 321");
  await expect(vende.getByText("Quita el teléfono, el correo o el enlace")).toBeVisible();
  await resenar(vende, "5 de 5: Muy bien", "Puntual y amable.");
  await expect(vende.getByText("Ya se ve en el perfil de Pedro.")).toBeVisible();
  await expect(vende.getByRole("button", { name: "Dejar reseña" })).toHaveCount(0);

  // Pedro la deja desde su perfil, donde dice que le falta.
  await compra.goto("/perfil");
  await compra.getByRole("link", { name: /Ventas, compras y reseñas.*1 por hacer/ }).click();
  await expect(compra.getByText("Se lo compraste a Norma Vende")).toBeVisible();
  await expect(compra.getByText("Puntual y amable.")).toBeVisible();
  await revisarPantalla(compra, "sus ventas y compras");
  await tocar(compra, "Dejar reseña");
  await resenar(compra, "4 de 5: Bien", "Todo como en las fotos.");
  await expect(compra.getByText("Tu reseña")).toBeVisible();
  await expect(compra.getByRole("button", { name: "Dejar reseña" })).toHaveCount(0);

  // Cualquiera las ve, con el nombre corto de quien las escribió.
  await compra.getByRole("link", { name: "Norma Vende" }).click();
  const perfil = compra.getByRole("main").filter({ visible: true });
  await expect(perfil.getByRole("heading", { name: "Reseñas" })).toBeVisible();
  await expect(perfil.getByRole("listitem").filter({ hasText: "Pedro C." })).toContainText(
    /4 de 5 estrellas.*Le compró hoy.*Todo como en las fotos\./,
  );
  await expect(perfil.getByText("4.0", { exact: true })).toBeVisible();

  // La venta confirmada queda cerrada: ya no se puede devolver a la venta ni cambiar de persona.
  await vende.goto(ruta);
  await expect(vende.getByText("Se lo vendiste a Pedro Compra.")).toBeVisible();
  await expect(vende.getByRole("button", { name: "Volver a ponerla a la venta" })).toHaveCount(0);
  await expect(vende.getByRole("button", { name: "Elegir a otra persona" })).toHaveCount(0);

  // Si Pedro borra su cuenta, a Norma le quedan sus estrellas, pero no su nombre ni lo que contó.
  const deNorma = compra.url();
  await compra.goto("/perfil/cuenta");
  await tocar(compra, "Borrar mi cuenta");
  await tocar(compra, "Sí, borrar mi cuenta");
  await expect(compra.getByText("Borramos tu cuenta")).toBeVisible();
  await compra.goto(deNorma);
  await expect(perfil.getByRole("listitem").filter({ hasText: "Cerró su cuenta" })).toContainText(
    "4 de 5 estrellas",
  );
  await expect(perfil.getByText("Pedro C.")).toHaveCount(0);
  await expect(perfil.getByText("Todo como en las fotos.")).toHaveCount(0);
  await compra.context().close();
});

test("quien vende elige a otra persona si la primera dice que no", async ({ page: vende, browser }, info) => {
  test.slow();
  await crearCuenta(vende, { nombre: "Norma Duda", volver: "/vender" });
  const ruta = await publicarAlgo(vende, "Licuadora celeste");
  const [{ page: pedro }, { page: lucia }] = await Promise.all([
    otraPersona(browser, info, "Pedro Primero", ruta),
    otraPersona(browser, info, "Lucía Segunda", ruta),
  ]);
  await preguntar(pedro, "Norma");
  await preguntar(lucia, "Norma");

  await vende.goto(ruta);
  await tocar(vende, "Marcar como vendida");
  // Sin elegir no pasa nada: se le dice.
  const elegir = elegirComprador(vende);
  await tocar(elegir, "Marcar como vendida");
  await expect(vende.getByText("Elige una opción.")).toBeVisible();
  await elegir.getByText("Pedro Primero").click();
  await tocar(elegir, "Marcar como vendida");
  await expect(vende.getByText("Falta que Pedro Primero confirme la compra.")).toBeVisible();

  await tocar(pedro, "No fui yo");
  await vende.goto("/perfil/ventas");
  await expect(vende.getByText("Pedro dice que no lo compró.")).toBeVisible();
  await vende.getByRole("link", { name: "Elegir a otra persona" }).click();
  await expect(vende.getByRole("radio", { name: /Pedro Primero.*Dijo que no lo compró/ })).toBeDisabled();
  await elegir.getByText("Lucía Segunda").click();
  await tocar(elegir, "Marcar como vendida");
  await expect(vende.getByText("Falta que Lucía Segunda confirme la compra.")).toBeVisible();

  // A Pedro ya no le queda nada pendiente con esta venta.
  await expect(pedro.getByText("¿Te equivocaste?")).toHaveCount(0);
  await tocar(lucia, "Sí, lo compré");
  await expect(lucia.getByRole("button", { name: "Dejar reseña" })).toBeVisible();
  await Promise.all([pedro.context().close(), lucia.context().close()]);
});
