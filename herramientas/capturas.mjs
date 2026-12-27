// Toma las capturas del README. Necesita la app encendida en otra ventana:
// primero `npm run servidor:pruebas` y después `npm run capturas`.

import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { chromium, devices } from "@playwright/test";

import { PUERTO, PUERTO_SUPABASE } from "./puertos-pruebas.mjs";

const CARPETA = fileURLToPath(new URL("../docs/capturas/", import.meta.url));
const ESCRITORIO = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 };
const CELULAR = {
  ...devices["Pixel 7"],
  viewport: { width: 375, height: 812 },
  deviceScaleFactor: 2,
};

const navegador = await chromium.launch({ channel: "msedge" });

/** Abre una pantalla como la vería una persona y devuelve la foto. */
async function capturar(tamano, preparar) {
  const contexto = await navegador.newContext({
    ...tamano,
    baseURL: `http://localhost:${PUERTO}`,
    locale: "es-PE",
    timezoneId: "America/Lima",
    reducedMotion: "reduce",
  });
  const pagina = await contexto.newPage();
  await preparar(pagina);
  await pagina.waitForLoadState("networkidle");
  await pagina.evaluate(() => document.fonts.ready);
  const foto = await pagina.screenshot();
  await contexto.close();
  return `data:image/png;base64,${foto.toString("base64")}`;
}

async function pedirCodigo(pagina, correo) {
  await pagina.goto("/entrar");
  await pagina.getByLabel("Tu correo").fill(correo);
  await pagina.getByRole("button", { name: "Enviarme el código" }).click();
  await pagina.getByRole("heading", { name: "Revisa tu correo" }).waitFor();
}

async function llegarABienvenida(pagina) {
  const correo = `marisol-${Date.now()}@demo.test`;
  await pedirCodigo(pagina, correo);
  const buzon = await fetch(`http://127.0.0.1:${PUERTO_SUPABASE}/buzon.json?correo=${correo}`);
  const [mensaje] = await buzon.json();
  await pagina.getByLabel("Código de 6 números").fill(mensaje.subject.match(/\d{6}/)[0]);
  await pagina.waitForURL("**/bienvenida**");
  await pagina.getByLabel("Tu nombre").fill("Marisol Rojas");
  await pagina.getByLabel("Tu distrito").selectOption({ label: "Lince" });
  await pagina.evaluate(() => document.activeElement?.blur());
}

const inicio = (pagina) => pagina.goto("/");
const perfil = (pagina) => pagina.goto("/u/rosaq234");
const codigo = (pagina) => pedirCodigo(pagina, "rosa@demo.test");

const [inicioGrande, inicioChico, fotoCodigo, fotoBienvenida, fotoPerfil] = await Promise.all([
  capturar(ESCRITORIO, inicio),
  capturar(CELULAR, inicio),
  capturar(CELULAR, codigo),
  capturar(CELULAR, llegarABienvenida),
  capturar(CELULAR, perfil),
]);

const borde = "box-shadow:0 0 0 1px #e6dce2";
const portada = `
  <body style="margin:0;width:1000px;height:650px;position:relative;overflow:hidden;background:#fbe9f1">
    <img src="${inicioGrande}" style="position:absolute;left:44px;top:44px;width:800px;border-radius:12px;${borde}">
    <img src="${fotoPerfil}" style="position:absolute;right:44px;bottom:36px;width:226px;border-radius:24px;${borde},0 16px 40px #231a2133">
  </body>`;
const celular = (foto) => `
  <body style="margin:0;width:242px;background:transparent">
    <img src="${foto}" style="display:block;margin:1px;width:240px;border-radius:22px;${borde}">
  </body>`;

await mkdir(CARPETA, { recursive: true });
const pagina = await navegador.newPage({ deviceScaleFactor: 2 });
for (const [archivo, html, width, height] of [
  ["portada.jpg", portada, 1000, 650],
  ["inicio.png", celular(inicioChico), 242, 522],
  ["codigo.png", celular(fotoCodigo), 242, 522],
  ["bienvenida.png", celular(fotoBienvenida), 242, 522],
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
