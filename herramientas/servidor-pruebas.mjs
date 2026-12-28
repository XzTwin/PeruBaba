// Lo enciende Playwright (`npm run test:e2e`): compila la app como si fuera a
// publicarse y la sirve con un Supabase de prueba. Usa otra carpeta y otros
// puertos, así que se puede correr con `npm run demo` abierto.

import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { PUERTO, PUERTO_SUPABASE } from "./puertos-pruebas.mjs";
import { encenderSupabaseLocal } from "./supabase-local.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NEXT = path.join(RAIZ, "node_modules/next/dist/bin/next");
const SITIO = `http://localhost:${PUERTO}`;

const local = await encenderSupabaseLocal({
  puerto: PUERTO_SUPABASE,
  sitio: SITIO,
  minutosParaCorreo: 0,
});

const env = {
  ...process.env,
  CARPETA_NEXT: ".next-pruebas",
  ...local.entorno,
  NEXT_PUBLIC_BUZON_DEMO: "",
};

const correr = (...argumentos) =>
  spawn(process.execPath, [NEXT, ...argumentos], { cwd: RAIZ, stdio: "inherit", env });

const compilacion = correr("build");
const codigo = await new Promise((listo) => compilacion.on("exit", listo));
if (codigo !== 0) process.exit(codigo ?? 1);

const servidor = correr("start", "--port", String(PUERTO));
process.on("SIGTERM", () => servidor.kill());
process.on("SIGINT", () => servidor.kill());
servidor.on("exit", (salida) => process.exit(salida ?? 0));
