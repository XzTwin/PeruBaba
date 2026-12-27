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

/** Tiempo de respuesta en palabras. Null si todavía no hay datos. */
export function describirRespuesta(minutos: number | null) {
  if (minutos === null) return null;
  if (minutos <= 15) return "Suele responder en minutos";
  if (minutos <= 60) return "Suele responder en menos de 1 hora";
  if (minutos < 24 * 60) return `Suele responder en unas ${Math.max(2, Math.round(minutos / 60))} horas`;
  if (minutos <= 48 * 60) return "Suele responder en un día";
  return "Suele tardar varios días en responder";
}

/** "4.8 de 5, 23 reseñas" para leer en voz alta. */
export function describirResenas(promedio: number, total: number) {
  return `${promedio.toFixed(1)} de 5, ${total} ${total === 1 ? "reseña" : "reseñas"}`;
}
