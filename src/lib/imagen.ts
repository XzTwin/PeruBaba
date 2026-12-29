/**
 * Las fotos se achican en el mismo celular: suben en un instante aunque la
 * conexión sea mala, y pierden los datos ocultos de la cámara (entre ellos, la
 * ubicación exacta donde se tomaron).
 */
export class FotoIlegible extends Error {}

type Recorte = { x: number; y: number; ancho: number; alto: number };

const LADO_PERFIL = 320;
const LADO_GRANDE = 1280;
const LADO_MINI = 480;
/** Para que se lean las letras chicas de un DNI. */
const LADO_DOCUMENTO = 1600;
const PESO_DOCUMENTO = 1_400_000;
/** WhatsApp no muestra la vista previa si la foto pesa mucho. */
const PESO_MAXIMO = 300_000;

export async function prepararFotoPerfil(archivo: Blob): Promise<Blob> {
  return conImagen(archivo, async (imagen) => {
    const { naturalWidth: ancho, naturalHeight: alto } = imagen;
    const lado = Math.min(ancho, alto);
    // En un retrato la cara está arriba del centro: se recorta más de abajo.
    const recorte = { x: (ancho - lado) / 2, y: (alto - lado) * 0.35, ancho: lado, alto: lado };
    const lienzo = dibujar(imagen, recorte, LADO_PERFIL, LADO_PERFIL);
    return exportarLiviano(lienzo, 0.85);
  });
}

export async function prepararFotoDocumento(archivo: Blob): Promise<Blob> {
  return conImagen(archivo, async (imagen) => {
    const { naturalWidth: ancho, naturalHeight: alto } = imagen;
    if (Math.max(ancho, alto) < 500) throw new Error("Muy chica para leerla");
    const escala = Math.min(1, LADO_DOCUMENTO / Math.max(ancho, alto));
    const todo = { x: 0, y: 0, ancho, alto };
    const lienzo = dibujar(imagen, todo, Math.round(ancho * escala), Math.round(alto * escala));
    return exportarHasta(lienzo, 0.88, PESO_DOCUMENTO);
  });
}

export type FotoPreparada = { grande: Blob; mini: Blob; ancho: number; alto: number };

/**
 * Dos versiones de la foto de un producto: una grande en JPEG, que también sirve
 * para la vista previa de WhatsApp, y una chica para las listas.
 */
export async function prepararFotoProducto(archivo: Blob): Promise<FotoPreparada> {
  return conImagen(archivo, async (imagen) => {
    const { naturalWidth, naturalHeight } = imagen;
    const [menor, mayor] = [naturalWidth, naturalHeight].sort((a, b) => a - b);
    if (menor < 100 || mayor > menor * 5) throw new Error("Medidas raras");

    const todo = { x: 0, y: 0, ancho: naturalWidth, alto: naturalHeight };
    const escala = Math.min(1, LADO_GRANDE / mayor);
    const ancho = Math.round(naturalWidth * escala);
    const alto = Math.round(naturalHeight * escala);
    const lienzo = dibujar(imagen, todo, ancho, alto);

    const grande = await exportarHasta(lienzo, 0.8, PESO_MAXIMO);

    const reduccion = Math.min(1, LADO_MINI / Math.min(ancho, alto));
    const chico = dibujar(
      lienzo,
      { x: 0, y: 0, ancho, alto },
      Math.round(ancho * reduccion),
      Math.round(alto * reduccion),
    );
    const mini = await exportarLiviano(chico, 0.75);
    // Los celulares con poca memoria la necesitan de vuelta antes de la foto siguiente.
    lienzo.width = chico.width = 0;
    return { grande, mini, ancho, alto };
  });
}

async function conImagen<T>(archivo: Blob, usar: (imagen: HTMLImageElement) => Promise<T>) {
  const url = URL.createObjectURL(archivo);
  try {
    const imagen = new Image();
    imagen.src = url;
    await imagen.decode();
    return await usar(imagen);
  } catch (causa) {
    throw new FotoIlegible("No se pudo leer la foto", { cause: causa });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function dibujar(origen: CanvasImageSource, de: Recorte, ancho: number, alto: number) {
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  const dibujo = lienzo.getContext("2d")!;
  // Una imagen con fondo transparente saldría negra.
  dibujo.fillStyle = "#fff";
  dibujo.fillRect(0, 0, ancho, alto);
  dibujo.imageSmoothingQuality = "high";
  dibujo.drawImage(origen, de.x, de.y, de.ancho, de.alto, 0, 0, ancho, alto);
  return lienzo;
}

/** En JPEG, con la mejor calidad que no pase de ese peso. */
async function exportarHasta(lienzo: HTMLCanvasElement, calidad: number, peso: number) {
  let foto = await exportar(lienzo, "image/jpeg", calidad);
  for (let menos = calidad - 0.15; foto.size > peso && menos > 0.3; menos -= 0.15) {
    foto = await exportar(lienzo, "image/jpeg", menos);
  }
  return foto;
}

/** WebP pesa menos. Los navegadores que no lo crean devuelven otro formato sin avisar. */
async function exportarLiviano(lienzo: HTMLCanvasElement, calidad: number) {
  const webp = await exportar(lienzo, "image/webp", calidad);
  return webp.type === "image/webp" ? webp : exportar(lienzo, "image/jpeg", calidad);
}

function exportar(lienzo: HTMLCanvasElement, tipo: string, calidad: number) {
  return new Promise<Blob>((listo, fallo) => {
    lienzo.toBlob((blob) => (blob ? listo(blob) : fallo(new Error("Lienzo vacío"))), tipo, calidad);
  });
}
