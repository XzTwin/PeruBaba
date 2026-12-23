// `npm run demo`: abre la app completa sin crear cuentas ni configurar nada.
// Usa un Supabase de prueba que vive en memoria: al cerrar, todo se borra.

import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { encenderSupabaseLocal } from "./supabase-local.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUERTO = Number(process.env.PORT ?? 3000);
const SITIO = `http://localhost:${PUERTO}`;

let local;
try {
  local = await encenderSupabaseLocal({ sitio: SITIO });
} catch (error) {
  if (error.code !== "EADDRINUSE") throw error;
  console.error("\nYa hay un Supabase local usando el puerto 54321.");
  console.error("Cierra la otra ventana donde corre la demo y vuelve a intentar.\n");
  process.exit(1);
}

console.log(`
  Demo lista para usar. No necesita cuentas ni internet.

  App            ${SITIO}
  Buzón          ${local.url}/buzon   (aquí llegan los códigos para entrar)

  Para apagarla: Ctrl + C. Los datos se borran al cerrar.
`);

const next = spawn(
  process.execPath,
  [path.join(RAIZ, "node_modules/next/dist/bin/next"), "dev", "--port", String(PUERTO)],
  {
    cwd: RAIZ,
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_PUBLIC_SITE_URL: SITIO,
      NEXT_PUBLIC_SUPABASE_URL: local.url,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.clavePublica,
      NEXT_PUBLIC_BUZON_DEMO: `${local.url}/buzon`,
    },
  },
);

const apagar = () => next.kill();
process.on("SIGINT", apagar);
process.on("SIGTERM", apagar);
next.on("exit", async (codigo) => {
  await local.cerrar();
  process.exit(codigo ?? 0);
});
