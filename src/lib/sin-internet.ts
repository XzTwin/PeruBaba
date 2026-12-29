/** Para cuando una acción ni siquiera llegó al servidor. */
export const SIN_INTERNET = {
  ok: false as const,
  mensaje: "No se pudo. Revisa tu internet y vuelve a intentar.",
};
