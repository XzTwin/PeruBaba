const MENSAJES: Record<string, string> = {
  // Supabase usa el mismo aviso para "equivocado" y para "vencido".
  otp_expired: "Ese código no es correcto o ya venció. Revisa los números o pide otro.",
  over_email_send_rate_limit: "Espera un minuto antes de pedir otro código.",
  over_request_rate_limit: "Hiciste muchos intentos seguidos. Espera unos minutos.",
  email_address_invalid: "Ese correo no existe. Revisa que esté bien escrito.",
  validation_failed: "Revisa tu correo. Debe ser como nombre@gmail.com.",
  user_banned: "Esta cuenta está suspendida. Escríbenos si crees que es un error.",
  signup_disabled: "Por ahora no estamos recibiendo cuentas nuevas.",
  // Solo aparece mientras falta configurar el envío de correos en Supabase.
  email_address_not_authorized:
    "El envío de correos todavía no está configurado. Mira docs/guia-supabase.md.",
};

/** Convierte un error de Supabase en una frase que dice qué pasó y qué hacer. */
export function mensajeDeEntrada(error: { code?: string; name?: string; status?: number }) {
  const conocido = error.code && MENSAJES[error.code];
  if (conocido) return conocido;
  if (error.name === "AuthRetryableFetchError" || error.status === 0) {
    return "No pudimos conectarnos. Revisa tu internet y vuelve a intentar.";
  }
  if (error.status === 429) return MENSAJES.over_request_rate_limit;
  return "Algo falló de nuestro lado. Espera un momento y vuelve a intentar.";
}
