const CLAVE = "aviso-al-llegar";

/** Deja un aviso para la página siguiente, cuando se va a cargar de cero. */
export function avisarAlLlegar(mensaje: string) {
  try {
    sessionStorage.setItem(CLAVE, mensaje);
  } catch {
    // Sin almacenamiento no hay aviso, pero todo lo demás funciona.
  }
}

export function recogerAviso() {
  try {
    const mensaje = sessionStorage.getItem(CLAVE);
    sessionStorage.removeItem(CLAVE);
    return mensaje;
  } catch {
    return null;
  }
}
