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
export const MOTIVOS = ["vender", "mensajes", "perfil"] as const;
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
