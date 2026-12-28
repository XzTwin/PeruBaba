// Mide cuánto toma publicar con un celular lento y 4G. La meta es menos de 30 segundos.
// Necesita la app encendida en otra ventana: primero `npm run servidor:pruebas`
// y después `npm run cronometro`. Con la laptop enchufada: con batería el procesador baja
// a la mitad y marca unos 5 segundos de más.

import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { abrir, CELULAR, entrar, fotosDeBicicleta, navegador } from "./navegar.mjs";

const META = 30;
const porSegundo = (megabits) => (megabits * 1_000_000) / 8;

// Como archivos, igual que en la galería: mandarlas por código tarda más y no es culpa de la app.
const carpeta = await mkdtemp(join(tmpdir(), "perubaba-"));
const fotos = await Promise.all(
  (await fotosDeBicicleta(3, 4000, 3000)).map(async ({ name, buffer }) => {
    await writeFile(join(carpeta, name), buffer);
    return join(carpeta, name);
  }),
);
const pagina = await abrir(CELULAR);
await entrar(pagina, "milagros@demo.test");

const cdp = await pagina.context().newCDPSession(pagina);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
await cdp.send("Network.enable");
await cdp.send("Network.emulateNetworkConditions", {
  offline: false,
  latency: 150,
  downloadThroughput: porSegundo(4),
  uploadThroughput: porSegundo(1.5),
});

// Lo que tarda la persona: mirar, elegir y escribir cuatro letras por segundo.
const mirar = (segundos) => pagina.waitForTimeout(segundos * 1000);
const escribir = (campo, texto) =>
  pagina.getByLabel(campo).pressSequentially(texto, { delay: 250 });
const tocar = (texto) => pagina.getByText(texto, { exact: true }).click();
const siguiente = () => pagina.getByRole("button", { name: "Siguiente" }).click();

async function publicar(titulo, precio, datos = []) {
  console.log(`\n${titulo}`);
  await pagina.goto("/vender");
  await pagina.getByRole("button", { name: "Elegir fotos" }).waitFor();
  const inicio = Date.now();
  const lleva = () => (Date.now() - inicio) / 1000;
  const anotar = (que) => console.log(`${lleva().toFixed(1).padStart(5)} s  ${que}`);

  await mirar(6);
  await pagina.getByLabel("Elegir fotos del producto").setInputFiles(fotos);
  await pagina.getByRole("list", { name: "Tus fotos" }).locator("img").first().waitFor();
  anotar("Eligió tres fotos y ya ve la primera");

  await mirar(1.5);
  await siguiente();
  await escribir("¿Qué vendes?", titulo);
  await mirar(0.7);
  await escribir("¿Cuánto pides?", precio);
  await mirar(1.5);
  await siguiente();
  anotar("Escribió qué vende y el precio");

  if (datos.length > 0) {
    await mirar(1.5);
    for (const dato of datos) {
      await tocar(dato);
      await mirar(1);
    }
    await siguiente();
    anotar(`Marcó ${datos.join(" y ")}`);
  }

  await mirar(2.5);
  await tocar("Buen estado");
  await mirar(1);
  await pagina.getByRole("button", { name: "Publicar" }).click();
  await pagina.getByRole("heading", { name: "Es tu publicación" }).waitFor({ timeout: 60_000 });
  anotar("Publicada");
  return lleva();
}

const tiempos = [
  await publicar("Bicicleta aro 26", "420"),
  // La ropa pide más: la prenda sale del título; para quién es y la talla se marcan.
  await publicar("Casaca de jean", "70", ["Mujer", "M"]),
];

if (Math.max(...tiempos) > META) {
  console.error(`Pasa de la meta de ${META} segundos.`);
  process.exitCode = 1;
}
await navegador.close();
await rm(carpeta, { recursive: true });
