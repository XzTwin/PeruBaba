import { URL_SITIO } from "@/lib/marca";

/**
 * Las estafas por chat suelen empezar igual: seguir por otro lado o pagar en una página
 * falsa. Aquí se reconocen los teléfonos, los correos y los enlaces para avisar al lado del
 * mensaje. El mensaje nunca se bloquea ni se cambia.
 */
export type Alerta = "enlace" | "contacto";

/** Un mensaje partido para dibujarlo: texto corriente y enlaces. */
export type Trozo = { texto: string; enlace?: URL };

// Sin las que también son palabras: en «Hola.me interesa» no hay ningún enlace.
const CONOCIDAS =
  "com|net|org|info|pe|app|io|link|page|site|online|shop|store|club|top|vip|live|click|xyz";
const ENLACES = new RegExp(
  [
    "(?:https?:\\/\\/|www\\.)[^\\s<>\"]+",
    // bit.ly/abc, wa.me/51987654321: cualquier dominio, si le sigue una ruta.
    "(?:[a-z0-9-]+\\.)+[a-z]{2,}\\/[^\\s<>\"]+",
    `(?:[a-z0-9-]+\\.)+(?:${CONOCIDAS})(?![a-z0-9@-])`,
  ].join("|"),
  "gi",
);
const CIERRES = /[.,;:!?¡¿)\]»”"'*_]+$/;

function leerEnlace(texto: string) {
  try {
    return new URL(/^https?:/i.test(texto) ? texto : `https://${texto}`);
  } catch {
    return undefined;
  }
}

export function partirEnTrozos(texto: string): Trozo[] {
  const trozos: Trozo[] = [];
  let fin = 0;
  for (const hallado of texto.matchAll(ENLACES)) {
    const encontrado = hallado[0].replace(CIERRES, "");
    const enlace = leerEnlace(encontrado);
    // «ana@example.com» es un correo, no un enlace a example.com.
    if (!enlace || texto[hallado.index - 1] === "@") continue;
    if (hallado.index > fin) trozos.push({ texto: texto.slice(fin, hallado.index) });
    trozos.push({ texto: encontrado, enlace });
    fin = hallado.index + encontrado.length;
  }
  if (fin < texto.length) trozos.push({ texto: texto.slice(fin) });
  return trozos;
}

/** Los de la misma web se abren sin aviso: casi siempre son de otra publicación. */
export const esDeAqui = (enlace: URL, sitio = URL_SITIO) => enlace.origin === new URL(sitio).origin;

const EN_LETRAS = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"];
const NUMERO_EN_LETRAS = new RegExp(EN_LETRAS.join("|"), "g");

const CONTACTOS = [
  // Un celular peruano: nueve números que empiezan con 9, juntos o separados.
  /(?:^|\D)(?:51[\s.-]{0,3})?9(?:[\s.-]{0,3}\d){8}(?!\d)/,
  // Un fijo de Lima con su código: (01) 234-5678.
  /(?:^|\D)01\)?[\s.-]{0,3}\d{3}[\s.-]{0,3}\d{4}(?!\d)/,
  // Uno de otro país.
  /\+\d(?:[\s.-]{0,3}\d){7,14}(?!\d)/,
  // Un correo.
  /[^\s@]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/i,
];

/** Null si el mensaje no trae nada de cuidado. */
export function buscarAlerta(texto: string, sitio = URL_SITIO): Alerta | null {
  if (partirEnTrozos(texto).some(({ enlace }) => enlace && !esDeAqui(enlace, sitio))) return "enlace";
  const conNumeros = texto
    .toLowerCase()
    .replace(NUMERO_EN_LETRAS, (palabra) => String(EN_LETRAS.indexOf(palabra)));
  return CONTACTOS.some((forma) => forma.test(conNumeros)) ? "contacto" : null;
}
