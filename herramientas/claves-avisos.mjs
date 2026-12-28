// `npm run claves:avisos`: crea el par de claves con el que se firman los avisos al celular.
// Se hace una sola vez. Si se cambian, cada persona tiene que activar sus avisos de nuevo.

import { createECDH } from "node:crypto";
import { fileURLToPath } from "node:url";

export function crearClavesDeAvisos() {
  const claves = createECDH("prime256v1");
  claves.generateKeys();
  return {
    AVISOS_CLAVE_PUBLICA: claves.getPublicKey("base64url"),
    AVISOS_CLAVE_PRIVADA: claves.getPrivateKey("base64url").padStart(43, "A"),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log("\nCopia estas dos líneas en .env.local y en Vercel. La privada no se comparte.\n");
  for (const [nombre, valor] of Object.entries(crearClavesDeAvisos())) console.log(`${nombre}=${valor}`);
}
