// Conversaciones de mentira para la demo. Casi todas son de Rosa, que es la cuenta con la
// que se recorre la app: vende varias cosas y también compra una.

const PERSONAS = {
  rosa: "d0000000-0000-4000-8000-000000000001",
  luis: "d0000000-0000-4000-8000-000000000002",
  milagros: "d0000000-0000-4000-8000-000000000005",
  diego: "d0000000-0000-4000-8000-000000000006",
  yesenia: "d0000000-0000-4000-8000-000000000007",
  renzo: "d0000000-0000-4000-8000-000000000008",
  ana: "d0000000-0000-4000-8000-000000000009",
};

const HORA = 60;
const DIA = 24 * HORA;

// hace: minutos desde el primer mensaje. De cada mensaje: quién, cuántos minutos después del
// anterior y qué dijo. leyo: hasta qué mensaje, si no leyó todo.
const CONVERSACIONES = [
  {
    sobre: "dem2aa3x", compra: "diego", hace: HORA, leyo: { rosa: 4 },
    mensajes: [
      ["diego", 0, "¿Sigue disponible?"],
      ["rosa", 4, "Sí, sigue disponible"],
      ["diego", 1, "¿Cuál es el precio final?"],
      ["rosa", 3, "S/ 60 si la recoges hoy"],
      ["diego", 47, "Listo. ¿Nos vemos a las 6 en el Metro de Izaguirre?"],
    ],
  },
  {
    sobre: "dem2a38x", compra: "renzo", hace: 3 * HORA, leyo: { rosa: 0 },
    mensajes: [
      ["renzo", 0, "Hola, me interesa. Escríbeme al 987 654 321"],
      ["renzo", 1, "Te adelanto todo ahora si entras aquí: www.pago-al-toque.example/rosa"],
    ],
  },
  {
    sobre: "dem2a29x", compra: "yesenia", hace: DIA, leyo: { yesenia: 4 },
    mensajes: [
      ["yesenia", 0, "Hola, ¿la cuna va con colchón?"],
      ["rosa", 9, "Hola, Yesenia. No, solo la cuna. Le queda uno de 1.20 x 60"],
      ["yesenia", 14, "Ya, gracias. Lo converso en casa y te aviso"],
      ["rosa", 2, "Claro, sin apuro"],
      ["rosa", 5 * HORA, "Hoy me preguntaron por ella, pero te la guardo hasta el domingo"],
    ],
  },
  {
    sobre: "dem2aa4x", compra: "rosa", hace: 3 * DIA,
    mensajes: [
      ["rosa", 0, "¿Sigue disponible?"],
      ["luis", 35, "Sí. La puedes probar antes de pagar"],
      ["rosa", 6, "¿Dónde hacemos la entrega?"],
      ["luis", 20, "En el Real Plaza Salaverry, por la puerta principal. ¿El sábado te queda bien?"],
      ["rosa", 12, "Sí, a las 11 estoy ahí"],
      ["luis", 4, "Listo, llevo también el cargador"],
    ],
  },
  {
    // Larga a propósito: para ver cómo se piden los mensajes anteriores.
    sobre: "dem2aa9x", compra: "ana", hace: 5 * DIA,
    mensajes: [
      ["ana", 0, "¿Sigue disponible?"],
      ["rosa", 6, "Sí, sigue disponible"],
      ["ana", 2, "Qué bueno"],
      ["ana", 1, "¿Cuánto tiempo lo usaste?"],
      ["rosa", 4, "Casi un año, con mi segunda hija"],
      ["rosa", 1, "Está cuidado, siempre lo guardé con su funda"],
      ["ana", 3, "¿Las ruedas giran bien?"],
      ["rosa", 2, "Sí, las cuatro. Les puse aceite la semana pasada"],
      ["ana", 2, "¿Y el freno?"],
      ["rosa", 1, "También funciona"],
      ["ana", 5, "¿Cuánto pesa? Vivo en un tercer piso"],
      ["rosa", 8, "Unos 7 kilos. Se pliega con una mano"],
      ["ana", 1, "Ah, perfecto"],
      ["ana", 40, "¿Entra en la maletera de un auto chico?"],
      ["rosa", 7, "Sí, yo lo llevaba en un taxi sin problema"],
      ["ana", 3, "¿Cuál es el precio final?"],
      ["rosa", 2, "Te lo dejo en S/ 220"],
      ["ana", 2, "¿200 no sale?"],
      ["rosa", 5, "Mmm, 210 y te regalo el mosquitero"],
      ["ana", 1, "¡Trato hecho!"],
      ["ana", 2, "¿Dónde hacemos la entrega?"],
      ["rosa", 3, "¿Conoces el Mega Plaza?"],
      ["ana", 2, "Sí, pero vengo desde Surco"],
      ["rosa", 4, "Entonces en la estación Naranjal, así bajas del Metropolitano"],
      ["ana", 1, "Buenísimo"],
      ["ana", 1, "¿Mañana a las 5?"],
      ["rosa", 6, "Mejor a las 6, que salgo del trabajo"],
      ["ana", 1, "Ya, a las 6"],
      ["rosa", DIA, "Ya estoy en la puerta, con una casaca verde"],
      ["ana", 3, "Llego en 5 minutos"],
      ["rosa", 1, "Tranquila"],
      ["ana", 2 * HORA, "Ya en casa. A mi bebé le encantó"],
      ["rosa", 15, "¡Qué alegría! Que lo disfruten"],
    ],
  },
  {
    sobre: "dem2a42x", compra: "milagros", hace: 9 * DIA,
    mensajes: [
      ["milagros", 0, "¿Sigue disponible?"],
      ["rosa", 5, "Sí, sigue disponible"],
      ["milagros", 3, "¿Hace mucho ruido?"],
      ["rosa", 2, "Casi nada, dormimos con él prendido"],
      ["milagros", 20, "Lo recogí ayer y funciona muy bien. Gracias, Rosa"],
    ],
  },
  {
    sobre: "dem2a43x", compra: "rosa", hace: 5 * DIA,
    mensajes: [
      ["rosa", 0, "¿Sigue disponible?"],
      ["diego", 12, "Sí. ¿Para quién es?"],
      ["rosa", 4, "Para mi sobrino, tiene 12"],
      ["diego", 3, "Le va a quedar bien. ¿Nos vemos en el Parque Castilla?"],
      ["rosa", 5, "Sí, mañana a las 4"],
    ],
  },
];

export async function sembrarConversaciones(sql) {
  for (const [i, { sobre, compra, hace, mensajes, leyo = {} }] of CONVERSACIONES.entries()) {
    const total = mensajes.length;
    const [{ id, vendedor_id: vendedor }] = await sql(
      `insert into public.conversaciones (
         codigo, publicacion_id, titulo, comprador_id, vendedor_id, mensajes, creada_en
       )
       select $2, id, titulo, $3, vendedor_id, $4, now() - make_interval(mins => $5)
       from public.publicaciones where codigo = $1
       returning id, vendedor_id`,
      [sobre, `dem3aa${i + 2}x`, PERSONAS[compra], total, hace],
    );
    let faltan = hace;
    for (const [j, [quien, despues, texto]] of mensajes.entries()) {
      faltan -= despues;
      await sql(
        `insert into public.mensajes (id, conversacion_id, numero, autor_id, texto, enviado_en)
         values (gen_random_uuid(), $1, $2, $3, $4, now() - make_interval(mins => $5))`,
        [id, j + 1, PERSONAS[quien], texto, faltan],
      );
    }
    const vende = Object.keys(PERSONAS).find((persona) => PERSONAS[persona] === vendedor);
    await sql(
      `update public.conversaciones
       set leidos_comprador = $2, leidos_vendedor = $3,
           ultimo_en = now() - make_interval(mins => $4)
       where id = $1`,
      [id, leyo[compra] ?? total, leyo[vende] ?? total, faltan],
    );
  }
}
