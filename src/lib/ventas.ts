/** Cómo va una venta que alguien marcó a nombre de otra persona. */
export type SituacionVenta = "por-confirmar" | "confirmada" | "rechazada";

/** Lo que se dice en el chat al marcarla y al responder. */
export const PEDIR_CONFIRMACION = "Ya marqué la venta a tu nombre. ¿Me confirmas la compra?";
export const LO_COMPRE = "Sí, lo compré";
export const NO_FUI_YO = "No fui yo";

/** Qué quiere decir cada estrella, de una a cinco: así todos entienden lo mismo. */
export const ESTRELLAS = ["Muy mal", "Mal", "Regular", "Bien", "Muy bien"] as const;
