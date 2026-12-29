// Toma las capturas del README. Necesita la app encendida en otra ventana:
// primero `npm run servidor:pruebas` y después `npm run capturas`.

import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { abrir, CELULAR, entrar, fotosDeBicicleta, navegador } from "./navegar.mjs";

const CARPETA = fileURLToPath(new URL("../docs/capturas/", import.meta.url));
const ESCRITORIO = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 };

/** Next descarta sin leer algunas páginas que pide por adelantado: la red nunca queda libre. */
const fotosListas = () =>
  [...document.images].every((foto) => {
    const { width, top, left } = foto.getBoundingClientRect();
    const seVe = width > 0 && top < innerHeight && left < innerWidth;
    return foto.complete || !seVe;
  });

/** Abre una pantalla como la vería una persona y devuelve la foto. */
async function capturar(tamano, preparar) {
  const pagina = await abrir(tamano);
  await preparar(pagina);
  await pagina.waitForFunction(fotosListas);
  await pagina.evaluate(() => document.fonts.ready);
  await pagina.waitForTimeout(500);
  const foto = await pagina.screenshot();
  await pagina.context().close();
  return `data:image/png;base64,${foto.toString("base64")}`;
}

async function inicio(pagina) {
  await pagina.goto("/");
  await pagina.getByLabel("¿En qué distrito estás?").selectOption({ label: "Miraflores" });
  await pagina.getByRole("button", { name: "Ver", exact: true }).click();
  await pagina.getByText("Miraflores y alrededores").waitFor();
}

async function vender(pagina) {
  await entrar(pagina, "fiorella@demo.test");
  await pagina.goto("/vender");
  await pagina
    .getByLabel("Elegir fotos del producto")
    .setInputFiles(await fotosDeBicicleta(4, 1200, 1200));
  await pagina.getByRole("button", { name: "Quitar foto 4" }).waitFor();
  await pagina.waitForFunction(() => !document.querySelector("[role=status][aria-label*=foto]"));
}

async function datos(pagina) {
  await entrar(pagina, "ana@demo.test");
  await pagina.goto("/vender");
  await pagina
    .getByLabel("Elegir fotos del producto")
    .setInputFiles(await fotosDeBicicleta(1, 800, 800));
  await pagina.getByRole("button", { name: "Siguiente" }).click();
  await pagina.getByLabel("¿Qué vendes?").fill("Casaca de niña, talla 8");
  await pagina.getByLabel("¿Cuánto pides?").fill("40");
  await pagina.getByRole("button", { name: "Siguiente" }).click();
  await pagina.getByRole("heading", { name: "Unos datos más" }).waitFor();
}

async function chat(pagina) {
  await entrar(pagina, "diego@demo.test");
  await pagina.goto("/mensajes/dem3aa2x");
  await pagina.getByRole("button", { name: "Ahora no" }).click();
}

async function alerta(pagina) {
  await entrar(pagina, "rosa@demo.test");
  await pagina.goto("/mensajes/dem3aa3x");
}

async function venta(pagina) {
  await entrar(pagina, "rosa@demo.test");
  await pagina.goto("/mensajes/dem3aa8x");
  await pagina.getByRole("button", { name: "Sí, lo compré" }).waitFor();
}

async function dni(pagina) {
  await entrar(pagina, "admin@demo.test");
  await pagina.goto("/admin/verificaciones");
  await pagina.getByRole("img", { name: "DNI de" }).waitFor();
}

async function perfil(pagina) {
  await pagina.goto("/u/rosaq234");
  await pagina.getByRole("heading", { name: "Reseñas" }).waitFor();
}

const ropa = (pagina) => pagina.goto("/ropa");
const buscar = (pagina) => pagina.goto("/buscar?q=bentilador");
const ficha = (pagina) => pagina.goto("/p/x-dem2aa3x");

const [inicioGrande, fichaChica] = await Promise.all([
  capturar(ESCRITORIO, inicio),
  capturar(CELULAR, ficha),
]);
const tomar = async ([nombre, preparar]) => [nombre, await capturar(CELULAR, preparar)];
const chicas = await Promise.all(
  Object.entries({ vender, buscar, chat, alerta, perfil, dni, ropa, datos }).map(tomar),
);
// Después, porque también entra como Rosa: un código nuevo anula el anterior.
chicas.push(await tomar(["venta", venta]));

const borde = "box-shadow:0 0 0 1px #e6dce2";
const portada = `
  <body style="margin:0;width:1000px;height:650px;position:relative;overflow:hidden;background:#fbe9f1">
    <img src="${inicioGrande}" style="position:absolute;left:44px;top:44px;width:800px;border-radius:12px;${borde}">
    <img src="${fichaChica}" style="position:absolute;right:44px;bottom:36px;width:226px;border-radius:24px;${borde},0 16px 40px #231a2133">
  </body>`;
const celular = (foto) => `
  <body style="margin:0;width:242px;background:transparent">
    <img src="${foto}" style="display:block;margin:1px;width:240px;border-radius:22px;${borde}">
  </body>`;

await mkdir(CARPETA, { recursive: true });
const pagina = await navegador.newPage({ deviceScaleFactor: 2 });
for (const [archivo, html, width, height] of [
  ["portada.jpg", portada, 1000, 650],
  ...chicas.map(([nombre, foto]) => [`${nombre}.png`, celular(foto), 242, 522]),
]) {
  await pagina.setViewportSize({ width, height });
  await pagina.setContent(`<!doctype html>${html}`);
  await pagina.screenshot({
    path: CARPETA + archivo,
    ...(archivo.endsWith(".jpg") ? { type: "jpeg", quality: 88 } : { omitBackground: true }),
  });
  console.log("Listo: docs/capturas/" + archivo);
}
await navegador.close();
