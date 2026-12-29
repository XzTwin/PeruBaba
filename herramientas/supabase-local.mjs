// Supabase de prueba: Postgres de verdad corriendo dentro de Node, sin Docker,
// sin cuentas y sin internet. Aplica las mismas migraciones que la nube, así que
// los permisos que se prueban aquí son los reales.
//
// Solo se usa en `npm run demo` y en las pruebas. La app nunca lo importa.

import { createHash, randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";

import { crearClavesDeAvisos } from "./claves.mjs";
import { sembrarConversaciones } from "./conversaciones-demo.mjs";
import { sembrarProductos } from "./productos-demo.mjs";
import { crearTiempoReal, ESQUEMA_REALTIME, puedeEscuchar } from "./tiempo-real-local.mjs";
import { sembrarVentas } from "./ventas-demo.mjs";

// Van antes de cargar Supabase Lite, que las lee al arrancar.
process.env.EXPERIMENTAL_STORAGE = "1";
process.env.DO_NOT_TRACK = "1";

const { App, InMemoryEmailDriver, SUPABASE_AUTH_HELPERS_SQL } = await import("@supabase/lite");
const { createPgliteConnection } = await import("@supabase/lite/pglite");
const { pg_trgm } = await import("@electric-sql/pglite/contrib/pg_trgm");

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Claves fijas y públicas: solo abren este Supabase de juguete.
export const CLAVE_PUBLICA = "sb_publishable_demo_local_perubaba";
const CLAVE_SECRETA = "sb_secret_demo_local_perubaba";
const SECRETO_JWT = "solo-para-pruebas-locales-de-perubaba-0123456789";
const CLAVE_DEL_RELOJ = "reloj-demo-local-perubaba";

// En la nube, estos roles y permisos ya existen antes de la primera migración.
const ROLES = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema extensions;
  grant usage on schema extensions to anon, authenticated, service_role;
`;
const PERMISOS_DE_FABRICA = `
  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  grant all on storage.buckets, storage.objects to anon, authenticated, service_role;
`;

/** Guarda las fotos en memoria. Se borran al apagar. No distingue versiones. */
class FotosEnMemoria {
  driver = new Map();
  /** Las de los datos de ejemplo: se dibujan la primera vez que alguien las mira. */
  porDibujar = new Map();
  #clave = (bucket, ruta) => `${bucket}/${ruta}`;

  #metadatos(objeto) {
    return {
      cacheControl: objeto.cacheControl,
      contentLength: objeto.datos.byteLength,
      size: objeto.datos.byteLength,
      mimetype: objeto.tipo,
      lastModified: objeto.fecha,
      eTag: objeto.etag,
      httpStatusCode: 200,
    };
  }

  async #buscar(bucket, ruta) {
    const clave = this.#clave(bucket, ruta);
    const dibujar = this.porDibujar.get(clave);
    if (dibujar && !this.driver.has(clave)) {
      const { datos, tipo } = await dibujar();
      await this.uploadObject(bucket, ruta, null, datos, tipo, "max-age=31536000");
    }
    const objeto = this.driver.get(clave);
    if (!objeto) throw Object.assign(new Error("Object not found"), { status: 404 });
    return objeto;
  }

  async uploadObject(bucket, ruta, _version, cuerpo, tipo, cacheControl) {
    const datos =
      cuerpo instanceof Uint8Array
        ? new Uint8Array(cuerpo)
        : new Uint8Array(await new Response(cuerpo).arrayBuffer());
    const objeto = {
      datos,
      tipo,
      cacheControl,
      fecha: new Date(),
      etag: `"${createHash("md5").update(datos).digest("hex")}"`,
    };
    this.driver.set(this.#clave(bucket, ruta), objeto);
    return this.#metadatos(objeto);
  }

  async getObject(bucket, ruta) {
    const objeto = await this.#buscar(bucket, ruta);
    return {
      metadata: this.#metadatos(objeto),
      httpStatusCode: 200,
      body: new Blob([objeto.datos], { type: objeto.tipo }).stream(),
    };
  }

  async headObject(bucket, ruta) {
    return this.#metadatos(await this.#buscar(bucket, ruta));
  }

  async copyObject(bucket, ruta, _version, otroBucket, otraRuta) {
    const objeto = await this.#buscar(bucket, ruta);
    this.driver.set(this.#clave(otroBucket, otraRuta), objeto);
    return { httpStatusCode: 200, eTag: objeto.etag, lastModified: objeto.fecha };
  }

  async deleteObject(bucket, ruta) {
    this.driver.delete(this.#clave(bucket, ruta));
    this.porDibujar.delete(this.#clave(bucket, ruta));
  }

  async deleteObjects(bucket, rutas) {
    for (const ruta of rutas) await this.deleteObject(bucket, ruta);
  }

  async privateAssetUrl(bucket, ruta) {
    return `memoria://${this.#clave(bucket, ruta)}`;
  }
}

async function leerMigraciones() {
  const carpeta = path.join(RAIZ, "supabase", "migrations");
  const archivos = (await readdir(carpeta)).filter((a) => a.endsWith(".sql")).sort();
  return Promise.all(
    archivos.map(async (archivo) => ({
      archivo,
      sql: await readFile(path.join(carpeta, archivo), "utf8"),
    })),
  );
}

/**
 * Crea el Supabase de prueba en memoria.
 * @param {{ semillas?: boolean, sitio?: string }} [opciones]
 */
export async function crearSupabaseLocal({ semillas = true, sitio = "http://localhost:3000" } = {}) {
  const connection = await createPgliteConnection({ pgliteOptions: { extensions: { pg_trgm } } });
  await connection.driver.exec(ROLES);
  await connection.driver.exec(SUPABASE_AUTH_HELPERS_SQL);
  const correos = new InMemoryEmailDriver();
  const correoConCodigo = {
    subject: "{{ .Token }} es tu código para entrar a PeruBaba",
    content_path: path.join(RAIZ, "supabase", "templates", "codigo.html"),
  };

  const app = new App({
    connection,
    auth: {
      enabled: true,
      jwt_secret: SECRETO_JWT,
      publishable_key: CLAVE_PUBLICA,
      secret_key: CLAVE_SECRETA,
      site_url: sitio,
      additional_redirect_urls: [`${sitio}/**`],
      enable_signup: true,
      email: {
        enable_signup: true,
        enable_confirmations: true,
        max_frequency: "1s",
        otp_length: 6,
        otp_expiry: 3600,
        template: { magic_link: correoConCodigo, confirmation: correoConCodigo },
      },
      external: {
        google: { enabled: true, client_id: "demo", secret: "demo" },
      },
    },
    storage: { enabled: true },
    options: { drivers: { email: correos } },
  });
  const fotos = new FotosEnMemoria();
  app._storageAdapter = fotos;

  await app.ensureSystemSchema();
  await connection.driver.exec(PERMISOS_DE_FABRICA);
  await connection.driver.exec(ESQUEMA_REALTIME);
  // Supabase Lite daría acceso total a todas las tablas en el primer pedido y
  // taparía los permisos de las migraciones. Así rigen solo los que escribimos.
  connection.rlsState = "active";

  for (const { archivo, sql } of await leerMigraciones()) {
    try {
      await connection.driver.exec(sql);
    } catch (error) {
      throw new Error(`Falló la migración ${archivo}: ${error.message}`, { cause: error });
    }
  }
  /** Ejecuta SQL como dueño de la base. Solo para preparar pruebas. */
  const sql = async (texto, parametros) =>
    (await connection.driver.query(texto, parametros)).rows;

  if (semillas) {
    await connection.driver.exec(await readFile(path.join(RAIZ, "supabase", "seed.sql"), "utf8"));
    const porDibujar = { publicaciones: await sembrarProductos(sql) };
    await sembrarConversaciones(sql);
    porDibujar.documentos = await sembrarVentas(sql);
    for (const [bucket, dibujos] of Object.entries(porDibujar)) {
      for (const [ruta, dibujar] of dibujos) fotos.porDibujar.set(`${bucket}/${ruta}`, dibujar);
    }
  }
  await connection.clearSchemaCache();
  const almacenes = await sql("select id from storage.buckets where public");

  // Esta base tiene una sola conexión. Si dos pedidos se cruzan y uno falla, al
  // deshacer lo suyo deshace también lo que el otro estaba guardando: por ejemplo,
  // borra la sesión de quien acaba de entrar. En la nube no pasa. Aquí van de a uno.
  let ultimo = Promise.resolve();
  function enFila(tarea) {
    const resultado = ultimo.then(tarea);
    ultimo = resultado.catch(() => {});
    return resultado;
  }

  const tiempoReal = crearTiempoReal({
    secreto: SECRETO_JWT,
    autorizar: (sesion, tema) => enFila(() => puedeEscuchar(connection.driver, sesion, tema)),
  });
  // Postgres avisa recién cuando el cambio quedó guardado.
  await connection.driver.listen("tiempo_real", (id) => {
    void enFila(async () => {
      const [aviso] = await sql("select topic, event, payload from realtime.messages where id = $1", [id]);
      if (aviso) tiempoReal.repartir(aviso);
    });
  });

  return {
    atender: crearAtencion({
      app, correos, sql, fotos, enFila,
      publicos: new Set(almacenes.map(({ id }) => id)),
    }),
    tiempoReal,
    clavePublica: CLAVE_PUBLICA,
    claveSecreta: CLAVE_SECRETA,
    sql,
    /** Último código enviado a un correo. */
    ultimoCodigo: (correo) => ultimoCodigo(correos, correo),
    cerrar: () => connection.close(),
  };
}

/** Los que traen un código para entrar lo dicen al comienzo del asunto. */
const leerCodigo = ({ subject }) => subject.match(/^\d{6}/)?.[0] ?? null;

function ultimoCodigo(correos, correo) {
  const mensajes = correos.messages.get(correo.toLowerCase()) ?? [];
  return mensajes.map(leerCodigo).findLast(Boolean) ?? null;
}

const responderJson = (datos, status = 200) => Response.json(datos, { status });

const responderHtml = (html) =>
  new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });

const responderPagina = (titulo, cuerpo) =>
  responderHtml(
    `<!doctype html><html lang="es-PE"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${titulo}</title>
<style>body{font:17px/1.5 system-ui,sans-serif;max-width:34rem;margin:3rem auto;padding:0 1.25rem;color:#231a21}
h1{font-size:1.5rem}a.cuenta{display:block;padding:1rem;margin:.75rem 0;border:1px solid #ccc;border-radius:.75rem;color:inherit}
li{margin:.75rem 0}strong{font-size:1.4rem;letter-spacing:.08em}small{color:#62545e}</style>
<h1>${titulo}</h1>${cuerpo}</html>`,
  );

const escapar = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Dos cuentas de Google de mentira para probar ese camino sin salir de la laptop.
const CUENTAS_GOOGLE = [
  { correo: "lucia.google@demo.test", nombre: "Lucía Paredes" },
  { correo: "marco.google@demo.test", nombre: "Marco Antonio Quiroz" },
];

/** Agrega a Supabase Lite lo que le falta para parecerse a la nube. */
function crearAtencion({ app, correos, sql, fotos, publicos, enFila }) {
  const codigosGoogle = new Map();

  const pedirInterno = (ruta, datos) =>
    app.fetch(
      new Request(`http://127.0.0.1${ruta}`, {
        method: "POST",
        headers: { apikey: CLAVE_PUBLICA, "content-type": "application/json" },
        body: JSON.stringify(datos),
      }),
    );

  function elegirCuentaGoogle(url) {
    const enlaces = CUENTAS_GOOGLE.map(({ correo, nombre }) => {
      const destino = new URL(url);
      destino.searchParams.set("cuenta", correo);
      return `<a class="cuenta" href="${escapar(destino.pathname + destino.search)}">${nombre}<br><small>${correo}</small></a>`;
    });
    return responderPagina("Google de prueba", `<p>Elige una cuenta de mentira:</p>${enlaces.join("")}`);
  }

  function volverConCodigo(url) {
    const cuenta = CUENTAS_GOOGLE.find((c) => c.correo === url.searchParams.get("cuenta"));
    if (!cuenta) return responderJson({ error: "cuenta desconocida" }, 400);
    const codigo = randomUUID();
    codigosGoogle.set(codigo, { ...cuenta, reto: url.searchParams.get("code_challenge") });
    const destino = new URL(url.searchParams.get("redirect_to"));
    destino.searchParams.set("code", codigo);
    return Response.redirect(destino.toString(), 302);
  }

  async function canjearCodigoGoogle({ auth_code: codigo, code_verifier: verificador }) {
    const cuenta = codigosGoogle.get(codigo);
    const reto = createHash("sha256").update(verificador ?? "").digest("base64url");
    if (!cuenta || cuenta.reto !== reto) {
      return responderJson({ code: 400, error_code: "bad_code_verifier", msg: "código inválido" }, 400);
    }
    codigosGoogle.delete(codigo);
    await sql("update auth.users set recovery_sent_at = null, confirmation_sent_at = null where email = $1", [cuenta.correo]);
    await pedirInterno("/auth/v1/otp", { email: cuenta.correo, create_user: true });
    await sql("update auth.users set raw_user_meta_data = $2 where email = $1", [
      cuenta.correo,
      { full_name: cuenta.nombre, name: cuenta.nombre },
    ]);
    return verificar({ email: cuenta.correo, token: ultimoCodigo(correos, cuenta.correo), type: "email" });
  }

  // En la nube, type "email" sirve para cuentas nuevas y antiguas. Aquí hay que
  // decirle cuál de los dos casos es.
  async function verificar(datos) {
    if (datos.type !== "email") return pedirInterno("/auth/v1/verify", datos);
    const respuesta = await pedirInterno("/auth/v1/verify", { ...datos, type: "magiclink" });
    return respuesta.ok ? respuesta : pedirInterno("/auth/v1/verify", { ...datos, type: "signup" });
  }

  function mostrarBuzon(url) {
    const correo = url.searchParams.get("correo")?.toLowerCase();
    const mensajes = [...correos.messages.values()]
      .flat()
      .filter((m) => !correo || m.to === correo)
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
    if (url.pathname.endsWith(".json")) return responderJson(mensajes);
    if (url.pathname.endsWith("/ver")) {
      const elegido = mensajes.find((m) => m.sentAt === url.searchParams.get("enviado"));
      return elegido ? responderHtml(elegido.html) : responderJson({ error: "no existe" }, 404);
    }
    const lista = mensajes.map((m) => {
      const codigo = leerCodigo(m);
      const ver = `/buzon/ver?${new URLSearchParams({ correo: m.to, enviado: m.sentAt })}`;
      return `<li>${codigo ? `<strong>${codigo}</strong><br>` : ""}<a href="${escapar(ver)}">${escapar(m.subject)}</a><br><small>Para ${escapar(m.to)}</small></li>`;
    });
    return responderPagina(
      "Buzón de prueba",
      lista.length ? `<ul>${lista.join("")}</ul>` : "<p>Todavía no llega ningún correo.</p>",
    );
  }

  /** Hace de Resend, que envía los correos de mensajes sin leer. No repite el mismo intento. */
  const intentos = new Set();
  async function recibirCorreo(request) {
    const intento = request.headers.get("idempotency-key");
    if (!intentos.has(intento)) await correos.send(await request.json());
    intentos.add(intento);
    return responderJson({ id: randomUUID() });
  }

  /** Hace del servicio que entrega los avisos al navegador. Los guarda como llegan: cifrados. */
  const avisos = new Map();
  async function atenderPush(request, buzon) {
    const recibidos = avisos.get(buzon) ?? [];
    if (request.method !== "POST") return responderJson(recibidos);
    const cuerpo = Buffer.from(await request.arrayBuffer()).toString("base64url");
    avisos.set(buzon, [...recibidos, { cuerpo, cabeceras: Object.fromEntries(request.headers) }]);
    return new Response(null, { status: 201 });
  }

  async function atender(request) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/buzon")) return mostrarBuzon(url);
    if (url.pathname === "/resend/emails") return recibirCorreo(request);
    if (url.pathname.startsWith("/push/")) return atenderPush(request, url.pathname);

    if (url.pathname === "/auth/v1/authorize" && url.searchParams.get("provider") === "google") {
      return url.searchParams.has("cuenta") ? volverConCodigo(url) : elegirCuentaGoogle(url);
    }
    if (request.method === "POST" && url.pathname === "/auth/v1/verify") {
      return verificar(await request.json());
    }
    if (request.method === "POST" && url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "pkce") {
      return canjearCodigoGoogle(await request.json());
    }
    const respuesta = await app.fetch(request);
    if (request.method === "POST" && url.pathname.startsWith("/storage/v1/object/sign/") && respuesta.ok) {
      const { signedUrl } = await respuesta.json();
      return responderJson({ signedURL: signedUrl.replace(/^\/storage\/v1/, "") });
    }
    // La nube lista cada archivo sin su carpeta.
    if (url.pathname.startsWith("/storage/v1/object/list/") && respuesta.ok) {
      const archivos = await respuesta.json();
      return responderJson(archivos.map((uno) => ({ ...uno, name: uno.name.split("/").at(-1) })));
    }
    return url.pathname.startsWith("/rest/v1/") ? comoLaNube(respuesta) : respuesta;
  }

  // Las fotos públicas no pasan por la base, así que no hacen fila con lo demás.
  async function mostrarFoto(url) {
    const [, bucket, ruta] = url.pathname.match(/^\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
    const foto =
      publicos.has(bucket) &&
      (await fotos.getObject(bucket, decodeURIComponent(ruta)).catch(() => null));
    if (!foto) return responderJson({ statusCode: "404", error: "not_found" }, 400);
    return new Response(foto.body, {
      headers: {
        "content-type": foto.metadata.mimetype,
        "content-length": String(foto.metadata.contentLength),
        "cache-control": foto.metadata.cacheControl,
      },
    });
  }

  return (request) => {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname.startsWith("/storage/v1/object/public/")) {
      return mostrarFoto(url);
    }
    return enFila(() => atender(request));
  };
}

/**
 * Dos detalles que la nube escribe distinto: las fechas, "2026-12-23 13:10:37-05" →
 * "2026-12-23T13:10:37-05:00", y los errores, "error: no_disponible" → "no_disponible".
 */
async function comoLaNube(respuesta) {
  if (!respuesta.body || !respuesta.headers.get("content-type")?.includes("json")) return respuesta;
  const texto = (await respuesta.text())
    .replace(/"(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d(?:\.\d+)?[+-]\d\d)"/g, '"$1T$2:00"')
    .replace('"message":"error: ', '"message":"');
  const headers = new Headers(respuesta.headers);
  headers.delete("content-length");
  return new Response(texto, { status: respuesta.status, headers });
}

/** Hace de Supabase Cron, que llama a la app cada tanto. */
const llamarALaApp = (sitio, ruta) =>
  fetch(`${sitio}/api/${ruta}`, {
    method: "POST",
    headers: { authorization: `Bearer ${CLAVE_DEL_RELOJ}` },
  });

const encenderReloj = (sitio, cada) =>
  // Si falla, la app todavía no enciende o ya se apagó.
  setInterval(() => llamarALaApp(sitio, "avisos").catch(() => {}), cada);

/**
 * Enciende el Supabase de prueba en http://127.0.0.1:<puerto>.
 * Solo escucha en esta computadora.
 *
 * `minutosParaCorreo`: cuánto espera un mensaje sin leer antes de avisar por correo. Sin eso,
 * no se envía ninguno.
 */
export async function encenderSupabaseLocal({
  puerto = 54321,
  minutosParaCorreo,
  ...opciones
} = {}) {
  const local = await crearSupabaseLocal(opciones);
  // Las pruebas lo cortan y lo devuelven para ver qué hace la app sin base.
  let cortado = false;
  const servidor = createServer(async (req, res) => {
    if (req.url === "/cortar" || req.url === "/devolver") {
      cortado = req.url === "/cortar";
      if (cortado) local.tiempoReal.cortar();
      return res.end();
    }
    if (cortado) return req.socket.destroy();
    // Cada prueba nombra a su propio administrador. En la nube se hace a mano, en el panel de Supabase.
    if (req.url.startsWith("/nombrar-administrador?")) {
      await local.sql(
        "insert into public.administradores (persona_id) select id from auth.users where email = $1",
        [new URL(req.url, "http://local").searchParams.get("correo")],
      );
      return res.end();
    }

    // La limpieza de cada día, sin esperar a mañana.
    if (req.url === "/limpiar") {
      const respuesta = await llamarALaApp(opciones.sitio, "limpieza");
      return res.writeHead(respuesta.status, { "content-type": "application/json" }).end(await respuesta.text());
    }

    // Permite que la app, que vive en otro puerto, le hable desde el navegador.
    res.setHeader("access-control-allow-origin", "*");
    if (req.method === "OPTIONS") {
      res.setHeader("access-control-allow-methods", "GET, HEAD, POST, PUT, PATCH, DELETE");
      res.setHeader("access-control-allow-headers", req.headers["access-control-request-headers"] ?? "*");
      return res.writeHead(204).end();
    }
    try {
      const conCuerpo = !["GET", "HEAD"].includes(req.method);
      const respuesta = await local.atender(
        new Request(`http://127.0.0.1:${puerto}${req.url}`, {
          method: req.method,
          headers: Object.entries(req.headers).flatMap(([clave, valor]) =>
            [valor].flat().map((v) => [clave, v]),
          ),
          ...(conCuerpo && { body: Readable.toWeb(req), duplex: "half" }),
        }),
      );
      res.writeHead(respuesta.status, Object.fromEntries(respuesta.headers));
      if (respuesta.body) Readable.fromWeb(respuesta.body).pipe(res);
      else res.end();
    } catch (error) {
      console.error("Supabase de prueba:", error);
      res.writeHead(500).end();
    }
  });
  servidor.on("upgrade", (req, socket) => {
    if (cortado || !req.url.startsWith("/realtime/v1/websocket")) return socket.destroy();
    local.tiempoReal.conectar(req, socket);
  });
  await new Promise((listo, fallo) => {
    servidor.once("error", fallo);
    servidor.listen(puerto, "127.0.0.1", listo);
  });
  // Con el puerto 0, la computadora elige uno libre.
  const url = `http://127.0.0.1:${servidor.address().port}`;
  const reloj =
    minutosParaCorreo !== undefined &&
    encenderReloj(opciones.sitio, Math.max(minutosParaCorreo * 60_000, 2_000));
  return {
    ...local,
    url,
    /** Todo lo que la app necesita para usar este Supabase. */
    entorno: {
      NEXT_PUBLIC_SITE_URL: opciones.sitio,
      NEXT_PUBLIC_SUPABASE_URL: url,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: CLAVE_PUBLICA,
      SUPABASE_SECRET_KEY: CLAVE_SECRETA,
      ...crearClavesDeAvisos(),
      RESEND_API_KEY: "demo",
      CORREO_REMITENTE: "PeruBaba <avisos@demo.test>",
      CRON_SECRET: CLAVE_DEL_RELOJ,
      DNI_SECRETO: "solo-para-la-demo-y-las-pruebas-locales",
      AVISOS_DE_PRUEBA: url,
      MINUTOS_PARA_CORREO: String(minutosParaCorreo ?? ""),
    },
    cerrar: async () => {
      clearInterval(reloj);
      local.tiempoReal.cortar();
      servidor.closeAllConnections();
      await new Promise((listo) => servidor.close(listo));
      await local.cerrar();
    },
  };
}
