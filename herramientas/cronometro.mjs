// Mide cuánto toma publicar con un celular lento y 4G. La meta es menos de 30 segundos.
// Necesita la app encendida en otra ventana: primero `npm run servidor:pruebas`
// y después `npm run cronometro`.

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

await pagina.goto("/vender");
await pagina.getByRole("button", { name: "Elegir fotos" }).waitFor();

const inicio = Date.now();
const lleva = () => (Date.now() - inicio) / 1000;
const anotar = (que) => console.log(`${lleva().toFixed(1).padStart(5)} s  ${que}`);

// Lo que tarda la persona: mirar, elegir y escribir cuatro letras por segundo.
const mirar = (segundos) => pagina.waitForTimeout(segundos * 1000);
const escribir = (campo, texto) =>
  pagina.getByLabel(campo).pressSequentially(texto, { delay: 250 });

await mirar(6);
await pagina.getByLabel("Elegir fotos del producto").setInputFiles(fotos);
await pagina.getByRole("list", { name: "Tus fotos" }).locator("img").first().waitFor();
anotar("Eligió tres fotos y ya ve la primera");

await mirar(1.5);
await pagina.getByRole("button", { name: "Siguiente" }).click();
await escribir("¿Qué vendes?", "Bicicleta aro 26");
await mirar(0.7);
await escribir("¿Cuánto pides?", "420");
await mirar(1.5);
await pagina.getByRole("button", { name: "Siguiente" }).click();
anotar("Escribió qué vende y el precio");

await mirar(2.5);
await pagina.getByText("Buen estado").click();
await mirar(1);
await pagina.getByRole("button", { name: "Publicar" }).click();
await pagina.getByRole("heading", { name: "Es tu publicación" }).waitFor({ timeout: 60_000 });
anotar("Publicada");

if (lleva() > META) {
  console.error(`Pasa de la meta de ${META} segundos.`);
  process.exitCode = 1;
}
await navegador.close();
await rm(carpeta, { recursive: true });
