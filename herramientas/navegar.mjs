// Lo que comparten `capturas.mjs` y `cronometro.mjs`: abrir Edge, entrar y elegir fotos.
// Las dos necesitan la app encendida en otra ventana, con `npm run servidor:pruebas`.

import { chromium, devices } from "@playwright/test";
import sharp from "sharp";

import { dibujar } from "./dibujos.mjs";
import { PUERTO, PUERTO_SUPABASE } from "./puertos-pruebas.mjs";

export const CELULAR = {
  ...devices["Pixel 7"],
  viewport: { width: 375, height: 812 },
  deviceScaleFactor: 2,
};

export const navegador = await chromium.launch({ channel: "msedge" });

export async function abrir(tamano) {
  const contexto = await navegador.newContext({
    ...tamano,
    baseURL: `http://localhost:${PUERTO}`,
    locale: "es-PE",
    timezoneId: "America/Lima",
    reducedMotion: "reduce",
  });
  return contexto.newPage();
}

export async function pedirCodigo(pagina, correo) {
  await pagina.goto("/entrar");
  await pagina.getByLabel("Tu correo").fill(correo);
  await pagina.getByRole("button", { name: "Enviarme el código" }).click();
  await pagina.getByRole("heading", { name: "Revisa tu correo" }).waitFor();
}

export async function entrar(pagina, correo) {
  await pedirCodigo(pagina, correo);
  const buzon = await fetch(`http://127.0.0.1:${PUERTO_SUPABASE}/buzon.json?correo=${correo}`);
  const [mensaje] = await buzon.json();
  await pagina.getByLabel("Código de 6 números").fill(mensaje.subject.match(/\d{6}/)[0]);
  await pagina.waitForURL((url) => url.pathname !== "/entrar");
}

/** Fotos de una bicicleta, como si las acabaras de tomar. */
export const fotosDeBicicleta = (cuantas, ancho, alto) =>
  Promise.all(
    Array.from({ length: cuantas }, async (_, toma) => ({
      name: `${toma}.jpg`,
      mimeType: "image/jpeg",
      buffer: await sharp(Buffer.from(dibujar({ dibujo: "bicicleta" }, toma, ancho, alto)))
        .jpeg({ quality: 90 })
        .toBuffer(),
    })),
  );
