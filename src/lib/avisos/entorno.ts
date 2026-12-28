import "server-only";

/**
 * Lo que hace falta para avisar. Todo es opcional: si algo falta, ese aviso queda apagado y
 * la app no lo ofrece. La guía está en docs/guia-supabase.md.
 */
export function clavesDePush() {
  const {
    SUPABASE_SECRET_KEY: secreta,
    AVISOS_CLAVE_PUBLICA: publica,
    AVISOS_CLAVE_PRIVADA: privada,
  } = process.env;
  return secreta && publica && privada ? { publica, privada } : null;
}

export function cuentaDeCorreo() {
  const {
    SUPABASE_SECRET_KEY: secreta,
    CRON_SECRET: reloj,
    RESEND_API_KEY: clave,
    CORREO_REMITENTE: remitente,
  } = process.env;
  return secreta && reloj && clave && remitente ? { clave, remitente } : null;
}

export const hayAvisos = () => clavesDePush() !== null || cuentaDeCorreo() !== null;

/** En la demo y en las pruebas, el Supabase local recibe también los correos. */
export const SERVIDOR_DE_PRUEBA = process.env.AVISOS_DE_PRUEBA;
