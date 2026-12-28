// Dibuja los íconos de la app y la imagen que se ve al compartir por WhatsApp.
// Se corre a mano (`npm run imagenes`) cuando cambian el nombre, el lema o el color.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

import { MARCA } from "../src/lib/marca.ts";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lampara = await readFile(path.join(RAIZ, "public/ejemplos/lampara.svg"), "utf8");

const LETRAS = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gabarito:wght@800&display=block">`;

/** `margen` deja aire para que Android pueda recortar el ícono en círculo. */
const icono = ({ esquinas = 0, margen = 0 } = {}) => `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%" style="display:block">
    <rect width="64" height="64" rx="${esquinas}" fill="${MARCA.color}"/>
    <g transform="translate(32 32) scale(${1 - margen}) translate(-32 -32)">
      <path fill="#fff" fill-rule="evenodd" d="M7 16h34l16 16-16 16H7zM45 28.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z"/>
      <text x="12" y="40.800" font-family="Gabarito" font-weight="800" font-size="25" fill="${MARCA.color}">S/</text>
    </g>
  </svg>`;

/** El de la barra de arriba de Android: solo se ve su forma, siempre de un color. */
const insignia = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="4 4 56 56" width="100%" height="100%" style="display:block">
    <mask id="calado"><rect width="64" height="64" fill="#fff"/>
      <text x="11" y="41.500" font-family="Gabarito" font-weight="800" font-size="27" fill="#000">S/</text></mask>
    <path mask="url(#calado)" fill="#fff" fill-rule="evenodd" d="M5 14h37l18 18-18 18H5zM47 28a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>
  </svg>`;

const compartir = `
  <style>
    body{width:1200px;height:630px;display:grid;grid-template-columns:1fr 520px;background:#fff;font-family:Gabarito;font-weight:800}
    .texto{padding:64px 40px 60px 72px;display:flex;flex-direction:column;justify-content:space-between}
    .marca{font-size:52px;color:${MARCA.color}} .lema{font-size:86px;line-height:1;letter-spacing:-.015em;color:#231a21;text-wrap:balance}
    .foto{position:relative;overflow:hidden} .foto>svg{width:100%;height:100%;display:block}
    .precio{position:absolute;left:0;bottom:64px;height:112px;padding:0 92px 0 36px;font-size:72px;line-height:126px;color:#231a21;
      background:radial-gradient(circle at calc(100% - 42px) 50%,#0000 0 9px,#fff 10px);
      clip-path:polygon(0 0,calc(100% - 44px) 0,100% 50%,calc(100% - 44px) 100%,0 100%)}
  </style>
  <div class="texto"><div class="marca">${MARCA.nombre}</div><div class="lema">${MARCA.lema}.</div></div>
  <div class="foto">${lampara.replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ')}<div class="precio">S/ 65</div></div>`;

const IMAGENES = [
  { archivo: "public/icono-192.png", ancho: 192, html: icono({ esquinas: 15 }) },
  { archivo: "public/icono-512.png", ancho: 512, html: icono({ esquinas: 15 }) },
  { archivo: "public/icono-recortable-512.png", ancho: 512, html: icono({ margen: 0.24 }) },
  { archivo: "public/insignia.png", ancho: 96, html: insignia },
  { archivo: "src/app/apple-icon.png", ancho: 180, html: icono() },
  { archivo: "src/app/opengraph-image.jpg", ancho: 1200, alto: 630, html: compartir },
];

const navegador = await chromium.launch({ channel: "msedge" });
const pagina = await navegador.newPage();
for (const { archivo, ancho, alto = ancho, html } of IMAGENES) {
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.setContent(`<!doctype html>${LETRAS}<style>*{margin:0}</style><body>${html}</body>`);
  await pagina.evaluate(() => document.fonts.ready);
  const esJpg = archivo.endsWith(".jpg");
  await pagina.screenshot({
    path: path.join(RAIZ, archivo),
    ...(esJpg ? { type: "jpeg", quality: 86 } : { omitBackground: true }),
  });
  console.log("Listo:", archivo);
}
await navegador.close();
