import { enPalabras } from "./palabras";

const ORIGEN_FICTICIO = "http://interna.invalid";
const PANTALLAS_DE_ENTRADA = /^\/(entrar|bienvenida|auth)(\/|$)/;

/**
 * Deja pasar solo rutas de esta misma web. Sin esto, un enlace como
 * /entrar?volver=//otra-web.com mandaría a la persona a un sitio falso
 * justo después de entrar.
 */
export function rutaInterna(
  valor: string | string[] | null | undefined,
  porDefecto = "/",
): string {
  if (typeof valor !== "string" || !valor.startsWith("/")) return porDefecto;

  let url: URL;
  try {
    url = new URL(valor, ORIGEN_FICTICIO);
  } catch {
    return porDefecto;
  }

  const ruta = url.pathname + url.search + url.hash;
  const saleDeLaWeb = url.origin !== ORIGEN_FICTICIO || ruta.startsWith("//");
  if (saleDeLaWeb || PANTALLAS_DE_ENTRADA.test(url.pathname)) return porDefecto;
  return ruta;
}

/** Por qué se le pide entrar. Cambia el título de la pantalla. */
export const MOTIVOS = ["vender", "mensajes", "perfil", "guardar", "escribir", "reportar"] as const;
export type Motivo = (typeof MOTIVOS)[number];

export function leerMotivo(valor: string | string[] | undefined): Motivo | undefined {
  return MOTIVOS.find((motivo) => motivo === valor);
}

export function rutaEntrar({ volver, motivo }: { volver?: string; motivo?: Motivo } = {}) {
  const parametros = new URLSearchParams();
  if (volver) parametros.set("volver", volver);
  if (motivo) parametros.set("motivo", motivo);
  return parametros.size ? `/entrar?${parametros}` : "/entrar";
}

export function rutaBienvenida(volver: string) {
  return volver === "/" ? "/bienvenida" : `/bienvenida?${new URLSearchParams({ volver })}`;
}

export const rutaPerfilPublico = (codigo: string) => `/u/${codigo}`;

/**
 * /p/lampara-de-mesa-azul-7f3k9m2q. Lo que manda es el código del final: el título
 * está para que se entienda el enlace, y puede cambiar sin romperlo.
 */
export function rutaPublicacion({ codigo, titulo }: { codigo: string; titulo: string }) {
  const texto = enPalabras(titulo).join("-").slice(0, 50).replace(/-$/, "");
  return `/p/${texto && `${texto}-`}${codigo}`;
}

export const rutaConversacion = (codigo: string) => `/mensajes/${codigo}`;

export const rutaEditar = (codigo: string) => `/editar/${codigo}`;

/** Los códigos no tienen 0, 1, i, l ni o. Null si el enlace no puede existir. */
export function leerCodigo(enlace: string) {
  return /(?:^|-)([2-9a-hjkmnp-z]{8})$/.exec(enlace)?.[1] ?? null;
}
