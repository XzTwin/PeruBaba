import {
  createCipheriv,
  createECDH,
  createPrivateKey,
  hkdfSync,
  randomBytes,
  sign,
} from "node:crypto";

/**
 * Lo que piden Google, Apple, Mozilla y Microsoft para entregar un aviso: el texto cifrado
 * para ese navegador (RFC 8291), así ellos no pueden leerlo, y una firma que dice quién lo
 * manda (RFC 8292).
 */
export type Dispositivo = {
  endpoint: string;
  /** La clave pública del navegador. */
  clave: string;
  /** Un secreto que solo conocen el navegador y este servidor. */
  secreto: string;
};
export type Claves = { publica: string; privada: string };

const leer = (texto: string) => Buffer.from(texto, "base64url");
const derivar = (secreto: Buffer, sal: Buffer, uso: Buffer | string, largo: number) =>
  Buffer.from(hkdfSync("sha256", secreto, sal, uso, largo));

/** `fijo` es solo para las pruebas: en uso real, la sal y la clave cambian en cada aviso. */
export function cifrar(
  texto: string,
  { clave, secreto }: Pick<Dispositivo, "clave" | "secreto">,
  fijo?: { sal: Buffer; privada: Buffer },
) {
  const suya = leer(clave);
  const sal = fijo?.sal ?? randomBytes(16);
  const deUnUso = createECDH("prime256v1");
  if (fijo) deUnUso.setPrivateKey(fijo.privada);
  else deUnUso.generateKeys();
  const nuestra = deUnUso.getPublicKey();

  const comun = derivar(
    deUnUso.computeSecret(suya),
    leer(secreto),
    Buffer.concat([Buffer.from("WebPush: info\0"), suya, nuestra]),
    32,
  );
  const cifrador = createCipheriv(
    "aes-128-gcm",
    derivar(comun, sal, "Content-Encoding: aes128gcm\0", 16),
    derivar(comun, sal, "Content-Encoding: nonce\0", 12),
  );
  // El 2 marca dónde termina el texto.
  const cuerpo = Buffer.concat([
    cifrador.update(Buffer.concat([Buffer.from(texto), Buffer.from([2])])),
    cifrador.final(),
    cifrador.getAuthTag(),
  ]);
  const encabezado = Buffer.alloc(5);
  encabezado.writeUInt32BE(4096);
  encabezado.writeUInt8(nuestra.length, 4);
  return Buffer.concat([sal, encabezado, nuestra, cuerpo]);
}

export function firmar(endpoint: string, { publica, privada }: Claves, contacto: string) {
  const punto = leer(publica);
  const key = createPrivateKey({
    format: "jwk",
    key: {
      kty: "EC",
      crv: "P-256",
      d: privada,
      x: punto.subarray(1, 33).toString("base64url"),
      y: punto.subarray(33).toString("base64url"),
    },
  });
  const contenido = [
    { typ: "JWT", alg: "ES256" },
    {
      aud: new URL(endpoint).origin,
      exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
      sub: contacto,
    },
  ]
    .map((parte) => Buffer.from(JSON.stringify(parte)).toString("base64url"))
    .join(".");
  const firma = sign("sha256", Buffer.from(contenido), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${contenido}.${firma.toString("base64url")}, k=${publica}`;
}

const SERVICIOS = /(^|\.)(googleapis\.com|google\.com|mozilla\.com|windows\.com|apple\.com)$/;

/** La dirección la manda el navegador de cada persona: solo se llama a servicios conocidos. */
export function esServicioDeAvisos(endpoint: string) {
  const { protocol, hostname, port } = new URL(endpoint);
  return protocol === "https:" && port === "" && SERVICIOS.test(hostname);
}
