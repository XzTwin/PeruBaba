import { useSyncExternalStore } from "react";

/**
 * Recuerda a qué correo se mandó el código. En un celular con poca memoria,
 * Android cierra el navegador cuando la persona sale a mirar su correo: al
 * volver tiene que encontrar la pantalla del código, no empezar de nuevo.
 */
export type CodigoPendiente = { correo: string; enviadoEn: number };

const CLAVE = "codigo-pendiente";
const VIGENCIA = 60 * 60 * 1000;

const oyentes = new Set<() => void>();
let leido = false;
let actual: CodigoPendiente | null = null;

function leer() {
  if (!leido) {
    leido = true;
    try {
      const guardado: CodigoPendiente | null = JSON.parse(sessionStorage.getItem(CLAVE) ?? "null");
      if (guardado && Date.now() - guardado.enviadoEn < VIGENCIA) actual = guardado;
    } catch {
      // Sin almacenamiento disponible: se recuerda solo mientras siga abierta.
    }
  }
  return actual;
}

export function guardarCodigoPendiente(nuevo: CodigoPendiente | null) {
  leido = true;
  actual = nuevo;
  try {
    if (nuevo) sessionStorage.setItem(CLAVE, JSON.stringify(nuevo));
    else sessionStorage.removeItem(CLAVE);
  } catch {
    // Ver arriba.
  }
  for (const avisar of oyentes) avisar();
}

function suscribir(avisar: () => void) {
  oyentes.add(avisar);
  return () => oyentes.delete(avisar);
}

export function useCodigoPendiente() {
  return useSyncExternalStore(suscribir, leer, () => null);
}
