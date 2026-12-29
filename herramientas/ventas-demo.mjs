// Ventas, reseñas y trabajo pendiente del administrador, de mentira, para la demo.

import sharp from "sharp";

const persona = (numero) => `d0000000-0000-4000-8000-${String(numero).padStart(12, "0")}`;
const ROSA = persona(1);
const LUIS = persona(2);
const CARLA = persona(3);
const JOSE = persona(4);
const MILAGROS = persona(5);
const DIEGO = persona(6);
const YESENIA = persona(7);
const ANA = persona(9);
const FIORELLA = persona(10);

const VENTA = "Ya marqué la venta a tu nombre. ¿Me confirmas la compra?";
const COMPRA = "Sí, lo compré";

// Solo existen para que las reseñas tengan quién las firme.
const VECINOS = [
  "Jorge Medina", "Patricia Núñez", "Miguel Ángel Rojas", "Karina Lazo", "Óscar Palomino",
  "Lucero Mendoza", "Wilmer Cárdenas", "Gladys Huerta", "Kevin Paucar", "Sofía Benites",
  "Raúl Chumpitaz", "Nelly Ccori", "Alonso Vega", "Maribel Tello", "Édgar Soto", "Daniela Ríos",
  "Víctor Yupanqui", "Elena Campos", "Percy Aguilar", "Brenda Salas", "Hugo Ticona", "Janet Poma",
  "Iván Carrasco", "Rocío Alvarado",
].map((nombre, i) => ({ id: persona(101 + i), nombre }));

// [estrellas, qué dijo]. Después van las que solo dejaron estrellas: cuántas de 5 y cuántas de 4.
const RESENAS = [
  {
    sobre: ROSA, cincos: 14, cuatros: 1,
    dijeron: [
      [5, "Todo como en las fotos y llegó puntual."],
      [5, "Me ayudó a llevar la cuna hasta el taxi. Muy amable."],
      [4, "Buen producto. Demoró un poco en responder."],
      [5, "Me dejó probarlo antes de pagar."],
      [5, "Es la segunda vez que le compro."],
      [5, "Ropita limpia y bien doblada, como nueva."],
      [5, "Respondió todas mis preguntas con paciencia."],
    ],
  },
  {
    sobre: LUIS, cincos: 3, cuatros: 2,
    dijeron: [
      [5, "Me enseñó que todo funcionaba antes de pagar."],
      [4, "Todo bien, aunque cambió la hora a última hora."],
      [5, "Vino con su cargador y su caja, tal como dijo."],
    ],
  },
  {
    sobre: DIEGO, cincos: 30, cuatros: 6,
    dijeron: [
      [5, "La bici estaba recién engrasada, tal como dijo."],
      [3, "Tenía un rayón que no salía en las fotos."],
      [5, "Puntual y de buen trato."],
      [5, "Nos vimos en un lugar con gente. Todo tranquilo."],
      [5, "Explica bien lo que vende."],
    ],
  },
  {
    sobre: FIORELLA, cincos: 9, cuatros: 3,
    dijeron: [
      [5, "El mueble estaba bien envuelto y sin un golpe."],
      [4, "El color es un poco más oscuro que en la foto."],
      [5, "Muy atenta de principio a fin."],
    ],
  },
  {
    sobre: ANA, cincos: 1, cuatros: 2,
    dijeron: [
      [5, "Todo en orden."],
      [3, "Llegó 40 minutos tarde, pero el producto está bien."],
      [4, "Buen precio."],
    ],
  },
  {
    sobre: CARLA, cincos: 1, cuatros: 0,
    dijeron: [[5, "Las zapatillas estaban como nuevas."], [4, "Respondió al día siguiente, pero cumplió."]],
  },
  { sobre: YESENIA, cincos: 1, cuatros: 0, dijeron: [[4, "Buen trato."]] },
  { sobre: MILAGROS, cincos: 0, cuatros: 0, vendio: true, dijeron: [[5, "Pagó completo y llegó a la hora."]] },
];

async function sembrarResenas(sql) {
  await sql(
    `insert into auth.users (
       id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
     )
     select v.id::uuid, 'authenticated', 'authenticated', 'vecino' || n || '@demo.test', '{}', '{}',
       now() - interval '200 days', now()
     from unnest($1::text[]) with ordinality as v (id, n)`,
    [VECINOS.map(({ id }) => id)],
  );
  await sql(
    `insert into public.perfiles (id, nombre, distrito_id, creado_en)
     select v.id::uuid, v.nombre, d.id, now() - interval '200 days'
     from unnest($1::text[], $2::text[]) with ordinality as v (id, nombre, n)
     join (select id, row_number() over (order by id) as n from public.distritos) d on d.n = v.n * 2`,
    [VECINOS.map(({ id }) => id), VECINOS.map(({ nombre }) => nombre)],
  );

  const filas = RESENAS.flatMap(({ sobre, dijeron, cincos, cuatros, vendio = false }, i) =>
    [...dijeron, ...Array(cuatros).fill([4]), ...Array(cincos).fill([5])].map(([estrellas, texto], j) => ({
      sobre, vendio, estrellas, texto: texto ?? null,
      autor: VECINOS[(i * 5 + j) % VECINOS.length].id,
      // Las que dicen algo van primero, para que se lean al abrir un perfil.
      dias: 11 + j * 4,
    })),
  );
  await sql(
    `insert into public.resenas (autor_id, sobre_id, autor_vendio, estrellas, texto, creada_en)
     select r.autor, r.sobre, r.vendio, r.estrellas, r.texto, now() - make_interval(days => r.dias)
     from jsonb_to_recordset($1::jsonb)
       as r (autor uuid, sobre uuid, vendio boolean, estrellas smallint, texto text, dias integer)`,
    [JSON.stringify(filas)],
  );
}

/** Deja una venta sobre una conversación que ya existe, con los mensajes que envía la app. */
async function sembrarVenta(sql, { conversacion, haceHoras, confirmada }) {
  const mensajes = confirmada ? [VENTA, COMPRA] : [VENTA];
  const [{ id }] = await sql(
    `insert into public.ventas (
       publicacion_id, conversacion_id, titulo, precio_centimos, moneda, vendedor_id, comprador_id,
       situacion, creada_en, respondida_en
     )
     select p.id, c.id, p.titulo, p.precio_centimos, p.moneda, c.vendedor_id, c.comprador_id,
       case when $3 then 'confirmada' else 'por-confirmar' end,
       now() - make_interval(hours => $2),
       case when $3 then now() - make_interval(hours => $2 - 1) end
     from public.conversaciones c
     join public.publicaciones p on p.id = c.publicacion_id
     where c.codigo = $1
     returning id`,
    [conversacion, haceHoras, confirmada],
  );
  for (const [i, texto] of mensajes.entries()) {
    await sql(
      `with nuevo as (
         insert into public.mensajes (id, conversacion_id, numero, autor_id, texto, enviado_en)
         select gen_random_uuid(), id, mensajes + 1,
           case when $2 = 0 then vendedor_id else comprador_id end, $3,
           now() - make_interval(hours => $4 - $2)
         from public.conversaciones where codigo = $1
         returning conversacion_id, numero, enviado_en
       )
       update public.conversaciones c
       set mensajes = n.numero, leidos_comprador = n.numero, leidos_vendedor = n.numero,
           ultimo_en = n.enviado_en
       from nuevo n where c.id = n.conversacion_id`,
      [conversacion, i, texto, haceHoras],
    );
  }
  return id;
}

/** Un documento que no se parece a ninguno de verdad, para probar la revisión. */
async function dibujarDocumento(nombre, numero) {
  const texto = (x, y, tamano, contenido, extra = "") =>
    `<text x="${x}" y="${y}" font-size="${tamano}" ${extra}>${contenido}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="860" viewBox="0 0 1280 860">
    <rect width="1280" height="860" fill="#8a6f55"/>
    <g transform="rotate(-2 640 430)" font-family="Arial, sans-serif" fill="#22303a">
      <rect x="110" y="95" width="1060" height="670" rx="36" fill="#dfeaf0"/>
      <rect x="110" y="95" width="1060" height="104" rx="36" fill="#4a7a93"/>
      <g fill="#fff">${texto(156, 164, 44, "DOCUMENTO DE PRUEBA", 'font-weight="700"')}</g>
      <rect x="160" y="250" width="300" height="380" rx="14" fill="#b9cbd6"/>
      <circle cx="310" cy="385" r="72" fill="#7f97a5"/>
      <path d="M190 630c0-90 54-140 120-140s120 50 120 140z" fill="#7f97a5"/>
      ${texto(510, 300, 28, "Nombre")}${texto(510, 352, 48, nombre, 'font-weight="700"')}
      ${texto(510, 430, 28, "Número")}${texto(510, 482, 52, numero, 'font-weight="700"')}
      ${texto(510, 560, 28, "Nacimiento")}${texto(510, 608, 40, "04/08/1991")}
      ${texto(160, 716, 30, "No es un documento real. Solo sirve en la demo.")}
    </g></svg>`;
  const datos = await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toBuffer();
  return { datos: new Uint8Array(datos), tipo: "image/jpeg" };
}

/** Dos personas esperan el sello. Devuelve cómo dibujar cada documento. */
async function sembrarVerificaciones(sql) {
  await sql(
    `insert into public.verificaciones (persona_id, situacion, huella, enviada_en, revisada_en)
     select id, 'aprobada', md5(id::text) || md5(codigo), verificado_en - interval '1 day', verificado_en
     from public.perfiles where verificado_en is not null`,
  );
  const documentos = new Map();
  for (const [i, { id, nombre, numero }] of [
    { id: JOSE, nombre: "José Flores", numero: "00000004" },
    { id: ANA, nombre: "Ana Paula Torres", numero: "00000009" },
  ].entries()) {
    const ruta = `${id}/d2000000-0000-4000-9000-00000000000${i + 1}.jpg`;
    documentos.set(ruta, () => dibujarDocumento(nombre, numero));
    await sql(
      `insert into storage.objects (bucket_id, name, owner, owner_id)
       values ('documentos', $1, $2::uuid, $2::text)`,
      [ruta, id],
    );
    await sql(
      `insert into public.verificaciones (persona_id, foto_path, enviada_en)
       values ($1, $2, now() - make_interval(hours => $3))`,
      [id, ruta, 30 - i * 25],
    );
  }
  return documentos;
}

async function sembrarReportes(sql) {
  await sql(
    `insert into public.reportes (tipo, objeto_id, reportado_id, reporta_id, motivo, copia, creado_en)
     select 'chat', c.id, c.comprador_id, c.vendedor_id, 'estafa',
       jsonb_build_object('nombre', p.nombre, 'mensajes', (
         select jsonb_agg(
           jsonb_build_object('suyo', m.autor_id = c.comprador_id, 'texto', m.texto, 'enviado_en', m.enviado_en)
           order by m.numero
         )
         from public.mensajes m where m.conversacion_id = c.id
       )),
       now() - interval '2 hours'
     from public.conversaciones c join public.perfiles p on p.id = c.comprador_id
     where c.codigo = 'dem3aa3x'`,
  );
  await sql(
    `insert into public.reportes (
       tipo, objeto_id, reportado_id, reporta_id, motivo, detalle, copia, creado_en
     )
     select 'publicacion', u.id, u.vendedor_id, $1, 'falso', 'Vi las mismas fotos en otra página.',
       jsonb_build_object(
         'nombre', p.nombre, 'titulo', u.titulo, 'descripcion', u.descripcion, 'detalle', u.detalle,
         'precio_centimos', u.precio_centimos, 'fotos', u.fotos
       ),
       now() - interval '20 hours'
     from public.publicaciones u join public.perfiles p on p.id = u.vendedor_id
     where u.titulo = 'Juego de ollas, 2 piezas'`,
    [VECINOS[3].id],
  );
}

async function sembrarReclamos(sql) {
  await sql(
    `select public.presentar_reclamo(
       gen_random_uuid(), 'reclamo', 'Gladys Huerta', 'dni', '00000108', 'gladys@demo.test',
       'Publiqué una mesa el lunes y al día siguiente ya no estaba entre mis publicaciones. Nadie me explicó por qué.',
       'servicio', p_pedido => 'Que me expliquen qué pasó y que la publicación vuelva a aparecer.'
     )`,
  );
  await sql(
    `update public.reclamos
     set creado_en = now() - interval '16 days',
         responder_hasta = interno.sumar_dias_habiles(current_date - 16, 15), copia_enviada_en = now()`,
  );
  await sql(
    `select public.presentar_reclamo(
       gen_random_uuid(), 'queja', 'Hugo Ticona', 'dni', '00000121', 'hugo@demo.test',
       'El código para entrar demoró casi una hora en llegar a mi correo.'
     )`,
  );
  await sql("update public.reclamos set copia_enviada_en = now()");
}

/** Va después de los productos y las conversaciones. */
export async function sembrarVentas(sql) {
  await sembrarResenas(sql);
  const ventilador = await sembrarVenta(sql, { conversacion: "dem3aa7x", haceHoras: 200, confirmada: true });
  await sembrarVenta(sql, { conversacion: "dem3aa8x", haceHoras: 90, confirmada: false });
  await sql(
    `insert into public.resenas (venta_id, autor_id, sobre_id, autor_vendio, estrellas, texto, creada_en)
     values ($1, $2, $3, false, 5, 'Funciona muy bien y casi no hace ruido.', now() - interval '8 days')`,
    [ventilador, MILAGROS, ROSA],
  );
  await sembrarReportes(sql);
  await sembrarReclamos(sql);
  return sembrarVerificaciones(sql);
}
