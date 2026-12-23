"use client";

import { useSyncExternalStore } from "react";

const sinCambios = () => () => {};

/**
 * Falso hasta que la página responde a los toques. Con internet lento, el
 * formulario se ve antes de funcionar: si alguien lo envía en ese momento, el
 * navegador recarga la página, borra lo escrito y deja el correo en la dirección.
 *
 * Por lo mismo, los campos usan `defaultValue` y se leen al enviar. Con `value`,
 * React borraría lo que se escribió antes de que la página estuviera lista.
 */
export function useListo() {
  return useSyncExternalStore(
    sinCambios,
    () => true,
    () => false,
  );
}
