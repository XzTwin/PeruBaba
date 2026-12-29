import {
  codigoDe,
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

test("borrar la cuenta se lleva todo, también lo que veía la otra persona", async ({ page: vende, browser }, info) => {
  test.slow();
  const correo = await crearCuenta(vende, { nombre: "Nelly Seva", volver: "/vender" });
  const ruta = await publicarAlgo(vende, "Olla arrocera");
  const foto = (await vende.getByRole("article").locator("img").first().getAttribute("src"))!;
  const { page: compra } = await otraPersona(browser, info, "Pablo Queda", ruta);
  expect((await compra.request.get(foto)).ok()).toBe(true);
  await preguntar(compra, "Nelly");

  await vende.goto("/perfil");
  await vende.getByRole("link", { name: "Borrar mi cuenta" }).click();
  await expect(vende.getByText("La otra persona también deja de verlos.")).toBeVisible();
  const abrir = vende.getByRole("button", { name: "Borrar mi cuenta", exact: true });
  await abrir.click();
  await revisarPantalla(vende, "confirmar que borra su cuenta");
  await vende.getByRole("button", { name: "No, conservarla" }).click();
  await abrir.click();
  await vende.getByRole("button", { name: "Sí, borrar mi cuenta" }).click();
  await vende.waitForURL((url) => url.pathname === "/");
  await expect(vende.getByText("Borramos tu cuenta")).toBeVisible();
  await vende.goto("/perfil");
  await expect(vende.getByRole("heading", { name: "Aquí estará tu perfil" })).toBeVisible();

  // Pablo tenía el chat abierto.
  await compra.getByLabel("Escribe tu mensaje", { exact: true }).fill("¿Hola?");
  await compra.getByRole("button", { name: "Enviar" }).click();
  await expect(compra.getByText("Esta conversación ya no existe.")).toBeVisible();
  await compra.goto("/mensajes");
  await expect(compra.getByRole("heading", { name: "Todavía no tienes mensajes" })).toBeVisible();
  await compra.goto(ruta);
  await expect(compra.getByRole("heading", { name: "Esta publicación ya no está" })).toBeVisible();
  expect((await compra.request.get(foto)).ok()).toBe(false);
  await compra.context().close();

  // Con el mismo correo se empieza de cero.
  await vende.goto("/entrar");
  await pedirCodigo(vende, correo);
  await escribirCodigo(vende, await codigoDe(correo));
  await expect(vende.getByRole("heading", { name: "Ya casi está" })).toBeVisible();
  await expect(vende.getByLabel("Tu nombre")).toHaveValue("");
});

test("para borrarla hay que entrar, y después se vuelve ahí", async ({ page }) => {
  await crearCuenta(page, { nombre: "Nelly Duda", volver: "/perfil/cuenta" });
  await expect(page.getByRole("button", { name: "Borrar mi cuenta" })).toBeVisible();
});
