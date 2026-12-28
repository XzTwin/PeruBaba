// El tiempo real que a Supabase Lite le falta: los avisos que la base envía a cada
// persona conectada. Habla el mismo protocolo que el cliente oficial y pregunta a la
// base quién puede escuchar, con las políticas de las migraciones.

import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// En la nube este esquema ya existe antes de la primera migración.
export const ESQUEMA_REALTIME = `
  create schema realtime;
  create table realtime.messages (
    id uuid primary key default gen_random_uuid(),
    topic text not null,
    extension text not null,
    event text,
    payload jsonb,
    private boolean default false,
    inserted_at timestamp not null default now()
  );
  alter table realtime.messages enable row level security;

  create function realtime.topic() returns text language sql stable as $$
    select nullif(current_setting('realtime.topic', true), '')::text;
  $$;
  create function realtime.send(payload jsonb, event text, topic text, private boolean default true)
  returns void language plpgsql as $$
  declare
    v_id uuid := gen_random_uuid();
  begin
    insert into realtime.messages (id, topic, extension, event, payload, private)
    values (v_id, topic, 'broadcast', event, payload, private);
    perform pg_notify('tiempo_real', v_id::text);
  end;
  $$;

  grant usage on schema realtime to anon, authenticated, service_role;
  grant select, insert on realtime.messages to anon, authenticated, service_role;
`;

/** Lo que dice la sesión, o null si la firma no es nuestra o ya venció. */
function leerSesion(token, secreto) {
  const [cabeza, datos, firma] = String(token ?? "").split(".");
  if (!firma) return null;
  const esperada = createHmac("sha256", secreto).update(`${cabeza}.${datos}`).digest();
  const recibida = Buffer.from(firma, "base64url");
  if (recibida.length !== esperada.length || !timingSafeEqual(recibida, esperada)) return null;
  const sesion = JSON.parse(Buffer.from(datos, "base64url").toString());
  return sesion.exp * 1000 > Date.now() ? sesion : null;
}

/** Igual que en la nube: escribe una fila, mira si esa persona podría leerla y deshace todo. */
export const puedeEscuchar = (base, sesion, tema) =>
  base.transaction(async (tx) => {
    const { rows } = await tx.query(
      "insert into realtime.messages (topic, extension) values ($1, 'broadcast') returning id",
      [tema],
    );
    await tx.query(
      `select set_config('request.jwt.claims', $1, true),
              set_config('request.jwt.claim.sub', $2, true),
              set_config('realtime.topic', $3, true)`,
      [JSON.stringify(sesion), sesion.sub, tema],
    );
    await tx.exec("set local role authenticated");
    const visto = await tx.query("select from realtime.messages where id = $1", [rows[0].id]);
    await tx.rollback();
    return visto.rows.length === 1;
  });

const TEXTO = 1;
const CIERRE = 8;
const SALUDO = 9;
const RESPUESTA = 10;

/** Un mensaje de WebSocket (RFC 6455), del servidor al navegador. */
function empaquetar(contenido, tipo = TEXTO) {
  const datos = Buffer.from(contenido);
  const corto = datos.length < 126;
  const cabeza = Buffer.alloc(corto ? 2 : 4);
  cabeza[0] = 0x80 | tipo;
  cabeza[1] = corto ? datos.length : 126;
  if (!corto) cabeza.writeUInt16BE(datos.length, 2);
  return Buffer.concat([cabeza, datos]);
}

/** Lo que manda el navegador puede llegar partido o varios juntos. Siempre viene enmascarado. */
function desempaquetar(alLlegar) {
  let pendiente = Buffer.alloc(0);
  return (trozo) => {
    pendiente = Buffer.concat([pendiente, trozo]);
    while (pendiente.length >= 2) {
      const tipo = pendiente[0] & 0x0f;
      const corto = pendiente[1] & 0x7f;
      const inicio = corto < 126 ? 2 : 4;
      if (pendiente.length < inicio) return;
      const largo = corto < 126 ? corto : pendiente.readUInt16BE(2);
      const fin = inicio + 4 + largo;
      if (pendiente.length < fin) return;
      const mascara = pendiente.subarray(inicio, inicio + 4);
      const datos = Uint8Array.from(
        pendiente.subarray(inicio + 4, fin),
        (byte, i) => byte ^ mascara[i % 4],
      );
      pendiente = pendiente.subarray(fin);
      alLlegar(tipo, Buffer.from(datos).toString());
    }
  };
}

export function crearTiempoReal({ secreto, autorizar }) {
  const conexiones = new Set();

  /** Acepta la conexión que pide el navegador. */
  function conectar(req, socket) {
    const llave = createHash("sha1")
      .update(`${req.headers["sec-websocket-key"]}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest("base64");
    socket.write(
      "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n" +
        `Sec-WebSocket-Accept: ${llave}\r\n\r\n`,
    );
    const conexion = { socket, canales: new Map() };
    conexiones.add(conexion);
    const enviar = (mensaje) => socket.writable && socket.write(empaquetar(JSON.stringify(mensaje)));

    async function atender([union, ref, canal, evento, datos]) {
      const responder = (status, response = {}) =>
        enviar([union, ref, canal, "phx_reply", { status, response }]);

      if (evento === "heartbeat") return responder("ok");
      if (evento === "phx_leave") {
        conexion.canales.delete(canal);
        return responder("ok");
      }
      if (evento !== "phx_join") return;

      const sesion = leerSesion(datos.access_token, secreto);
      const tema = canal.replace(/^realtime:/, "");
      if (!datos.config?.private || !sesion || !(await autorizar(sesion, tema))) {
        return responder("error", { reason: `Unauthorized: no puede escuchar ${tema}` });
      }
      conexion.canales.set(canal, union);
      responder("ok", { postgres_changes: [] });
    }

    socket.on(
      "data",
      desempaquetar((tipo, texto) => {
        if (tipo === TEXTO) void atender(JSON.parse(texto));
        else if (tipo === SALUDO) socket.write(empaquetar(texto, RESPUESTA));
        else if (tipo === CIERRE) socket.end(empaquetar("", CIERRE));
      }),
    );
    socket.on("close", () => conexiones.delete(conexion));
    socket.on("error", () => socket.destroy());
  }

  return {
    conectar,
    /** Le llega solo a quien está escuchando ese canal. */
    repartir({ topic, event, payload }) {
      const canal = `realtime:${topic}`;
      for (const { socket, canales } of conexiones) {
        if (!canales.has(canal) || !socket.writable) continue;
        const mensaje = [canales.get(canal), null, canal, "broadcast", { type: "broadcast", event, payload }];
        socket.write(empaquetar(JSON.stringify(mensaje)));
      }
    },
    cortar() {
      for (const { socket } of conexiones) socket.destroy();
    },
  };
}
