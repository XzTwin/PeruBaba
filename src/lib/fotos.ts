export const MAX_FOTOS = 8;
export const BUCKET_FOTOS = "publicaciones";

/** El nombre trae las medidas, así la página reserva el espacio antes de cargarla. */
export const NOMBRE_DE_FOTO = /^[0-9a-f-]{36}_(\d{2,4})x(\d{2,4})$/;

/** De cada foto hay dos archivos: uno grande para verla y uno chico para las listas. */
export const rutasDeFoto = (vendedorId: string, nombre: string) => ({
  grande: `${vendedorId}/${nombre}.jpg`,
  mini: `${vendedorId}/${nombre}-mini`,
});
