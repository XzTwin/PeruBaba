const mesYAnio = new Intl.DateTimeFormat("es-PE", {
  month: "long",
  year: "numeric",
  timeZone: "America/Lima",
});

/** 6500 → "S/ 65". Los céntimos solo aparecen si los hay. El espacio no se parte. */
export function formatearPrecio(centimos: number) {
  const soles = (centimos / 100).toLocaleString("es-PE", {
    minimumFractionDigits: centimos % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `S/\u00a0${soles}`;
}

/**
 * Entiende cómo escribe la gente un precio: "1500", "S/ 1,500", "1.500", "25.50".
 * Devuelve céntimos, o null si no se entiende.
 */
export function leerPrecio(texto: string) {
  const limpio = texto.replace(/s\/\.?|soles|\s/gi, "");
  const partes = /^(\d+|\d{1,3}(?:[.,]\d{3})+)(?:[.,](\d{1,2}))?$/.exec(limpio);
  if (!partes) return null;
  const soles = Number(partes[1].replace(/[.,]/g, ""));
  return soles * 100 + Number((partes[2] ?? "").padEnd(2, "0"));
}

const enLima = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" });
const diaEnLima = (fecha: Date) => Date.parse(enLima.format(fecha)) / 86_400_000;

/** "hoy", "ayer", "hace 3 días", "hace 2 semanas", "en octubre de 2026" */
export function formatearHace(fecha: string, ahora = new Date()) {
  const dias = diaEnLima(ahora) - diaEnLima(new Date(fecha));
  if (dias <= 0) return "hoy";
  if (dias === 1) return "ayer";
  if (dias < 7) return `hace ${dias} días`;
  if (dias < 14) return "hace una semana";
  if (dias < 31) return `hace ${Math.floor(dias / 7)} semanas`;
  return `en ${formatearMes(fecha)}`;
}

const horaEnLima = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Lima",
  hour: "2-digit",
  minute: "2-digit",
});

/** "10:42 a. m." Se arma a mano: cada navegador la escribe un poco distinto. */
export function formatearHora(fecha: string) {
  const [hora, minutos] = horaEnLima.format(new Date(fecha)).split(":");
  return `${Number(hora) % 12 || 12}:${minutos} ${Number(hora) < 12 ? "a" : "p"}.\u00a0m.`;
}

const enDia = (opciones: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", ...opciones });
const diaDeSemana = enDia({ weekday: "long" });
const diaYMes = enDia({ day: "numeric", month: "long" });
const enCorto = enDia({ day: "numeric", month: "numeric", year: "2-digit" });

/** Separa los mensajes de un chat: "Hoy", "Ayer", "Lunes 21 de diciembre". */
export function formatearDia(fecha: string, ahora = new Date()) {
  const dia = new Date(fecha);
  const dias = diaEnLima(ahora) - diaEnLima(dia);
  if (dias <= 0) return "Hoy";
  if (dias === 1) return "Ayer";
  const semana = diaDeSemana.format(dia);
  return `${semana[0].toUpperCase()}${semana.slice(1)} ${diaYMes.format(dia)}`;
}

/** Lo justo para una lista de chats: "10:42 a. m.", "ayer", "lunes", "21/12/26". */
export function formatearCuando(fecha: string, ahora = new Date()) {
  const dia = new Date(fecha);
  const dias = diaEnLima(ahora) - diaEnLima(dia);
  if (dias <= 0) return formatearHora(fecha);
  if (dias === 1) return "ayer";
  return (dias < 7 ? diaDeSemana : enCorto).format(dia);
}

const enLetras = enDia({ day: "numeric", month: "long", year: "numeric" });

/** "28 de diciembre de 2026". Un día sin hora, como "2027-01-19", es ese día en Lima. */
export function formatearFecha(fecha: string) {
  return enLetras.format(new Date(fecha.length === 10 ? `${fecha}T12:00:00-05:00` : fecha));
}

/** Cuántos días faltan. Negativo si ya pasó. */
export const diasHasta = (dia: string, ahora = new Date()) => Date.parse(dia) / 86_400_000 - diaEnLima(ahora);

/** El último día en que pudo nacer alguien que hoy ya cumplió esos años. */
export function nacidoAntesDe(anios: number, ahora = new Date()) {
  const [anio, mes, dia] = enLima.format(ahora).split("-").map(Number);
  return formatearFecha(new Date(Date.UTC(anio - anios, mes - 1, dia, 17)).toISOString());
}

/** "diciembre de 2026" */
export function formatearMes(fecha: string) {
  return mesYAnio.format(new Date(fecha));
}

/** "Rosa Quispe" → "RQ", "María de la Cruz" → "MC", "José" → "J" */
export function iniciales(nombre: string) {
  const palabras = nombre.trim().split(/\s+/);
  const elegidas = palabras.length > 1 ? [palabras[0], palabras.at(-1)!] : palabras;
  return elegidas.map((palabra) => [...palabra][0] ?? "").join("").toLocaleUpperCase("es");
}

/** Tiempo de respuesta en palabras. Null si todavía no hay datos. `breve` es para el chat. */
export function describirRespuesta(minutos: number | null, breve = false) {
  if (minutos === null) return null;
  const responde = breve ? "Responde" : "Suele responder";
  if (minutos <= 15) return `${responde} en minutos`;
  if (minutos <= 60) return `${responde} en menos de 1 hora`;
  if (minutos < 24 * 60) return `${responde} en unas ${Math.max(2, Math.round(minutos / 60))} horas`;
  if (minutos <= 48 * 60) return `${responde} en un día`;
  return `${responde} en varios días`;
}

/** "4.8 de 5, 23 reseñas" para leer en voz alta. */
export function describirResenas(promedio: number, total: number) {
  return `${promedio.toFixed(1)} de 5, ${total} ${total === 1 ? "reseña" : "reseñas"}`;
}
