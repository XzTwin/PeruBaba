import "server-only";

export type Fallo = { ok: false; mensaje: string };

export const SIN_SESION: Fallo = {
  ok: false,
  mensaje: "Tu sesión se cerró. Entra otra vez y vuelve a intentar.",
};
export const FALLA_NUESTRA: Fallo = {
  ok: false,
  mensaje: "No se pudo. Espera un momento y vuelve a intentar.",
};

/** Los motivos que da la base, dichos para una persona. */
const MOTIVOS: Record<string, string> = {
  demasiados_mensajes: "Enviaste muchos mensajes seguidos. Espera un minuto.",
  demasiadas_conversaciones: "Hoy ya les escribiste a 20 personas. Mañana puedes escribir a más.",
  bloqueado: "Ya no puedes escribirle a esta persona.",
  cuenta_suspendida: "Tu cuenta está suspendida. En tu perfil dice por qué.",
  tope_en_venta: "Ya tienes 50 publicaciones, el máximo. Elimina alguna o márcala como vendida.",
  tope_por_dia: "Hoy ya publicaste 20 cosas, el máximo. Mañana puedes publicar más.",
  nombre_verificado: "Tu nombre ya se comparó con tu DNI y no se puede cambiar.",
  nombre_en_revision: "No puedes cambiar tu nombre mientras revisamos tu DNI.",
  demasiadas_verificaciones: "Ya lo intentaste 5 veces este mes. Vuelve a intentar más adelante.",
  venta_confirmada: "Esa compra ya se confirmó y no se puede cambiar.",
  dijo_que_no: "Esa persona ya dijo que no lo compró. Elige a otra.",
  demasiados_reportes: "Hoy ya enviaste 10 reportes, el máximo. Mañana puedes enviar más.",
  demasiados_reclamos:
    "Con este correo ya se presentaron 5 hojas hoy, el máximo. Mañana puedes presentar otra.",
};

/** Dice qué pasó y qué hacer. Lo que no se esperaba queda anotado en el servidor. */
export function explicar(
  accion: string,
  error: { message: string },
  propios: Record<string, string> = {},
): Fallo {
  const mensaje = propios[error.message] ?? MOTIVOS[error.message];
  if (mensaje) return { ok: false, mensaje };
  console.error(accion, error);
  return FALLA_NUESTRA;
}
