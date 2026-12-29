// `npm run claves`: inventa las claves secretas de la app. Se hace una sola vez.
//
// Si cambian las de los avisos, cada persona tiene que activarlos de nuevo. Si cambia DNI_SECRETO,
// un DNI que ya verificó una cuenta podría verificar otra.

import { createECDH, randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

/** El par con el que se firman los avisos al celular. */
export function crearClavesDeAvisos() {
  const claves = createECDH("prime256v1");
  claves.generateKeys();
  return {
    AVISOS_CLAVE_PUBLICA: claves.getPublicKey("base64url"),
    AVISOS_CLAVE_PRIVADA: claves.getPrivateKey("base64url").padStart(43, "A"),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const claves = {
    ...crearClavesDeAvisos(),
    DNI_SECRETO: randomBytes(32).toString("hex"),
    CRON_SECRET: randomBytes(32).toString("hex"),
  };
  console.log("\nCopia estas cuatro líneas en .env.local y en Vercel. No se las muestres a nadie.\n");
  for (const [nombre, valor] of Object.entries(claves)) console.log(`${nombre}=${valor}`);
}
