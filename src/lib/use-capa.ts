"use client";

import { useSearchParams } from "next/navigation";

import { avanzar, retroceder } from "./historial";

/** Algo que se abre encima de la página y se cierra con el botón atrás del celular. */
export function useCapa(clave: string) {
  const valor = useSearchParams().get(clave);

  function direccion(nuevo?: string) {
    const { pathname, search } = window.location;
    const parametros = new URLSearchParams(search);
    if (nuevo) parametros.set(clave, nuevo);
    else parametros.delete(clave);
    return parametros.size ? `${pathname}?${parametros}` : pathname;
  }

  return {
    valor,
    abrir: (nuevo = "1") => avanzar(direccion(nuevo)),
    cerrar: () => retroceder(direccion()),
  };
}
