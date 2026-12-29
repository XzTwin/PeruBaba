/**
 * Pasos dentro de una misma pantalla: los del asistente, las fotos en grande, los
 * filtros. Quedan en el historial para que el botón atrás del celular los deshaga,
 * en vez de sacar a la persona de donde estaba.
 */
export function avanzar(direccion: string) {
  window.history.pushState({ dentro: true }, "", direccion);
}

/** Pasa de una cosa a otra sin sumar un paso: atrás las cierra juntas. */
export function cambiar(direccion: string) {
  window.history.replaceState({ dentro: true }, "", direccion);
}

/** Deshace el paso. A quien llegó directo por un enlace solo le cambia la dirección. */
export function retroceder(direccion: string) {
  if (window.history.state?.dentro) window.history.back();
  else window.history.replaceState(null, "", direccion);
}
