const LADO = 320;

export class FotoIlegible extends Error {}

/**
 * Recorta la foto en cuadrado y la reduce en el mismo celular: sube en un
 * instante aunque la conexión sea mala, y pierde los datos ocultos de la cámara
 * (entre ellos, la ubicación exacta donde se tomó).
 */
export async function prepararFotoPerfil(archivo: Blob): Promise<Blob> {
  const url = URL.createObjectURL(archivo);
  try {
    const imagen = new Image();
    imagen.src = url;
    await imagen.decode();

    const { naturalWidth: ancho, naturalHeight: alto } = imagen;
    const lado = Math.min(ancho, alto);
    const lienzo = document.createElement("canvas");
    lienzo.width = lienzo.height = LADO;
    const dibujo = lienzo.getContext("2d")!;
    dibujo.imageSmoothingQuality = "high";
    // En un retrato la cara está arriba del centro: se recorta más de abajo.
    dibujo.drawImage(imagen, (ancho - lado) / 2, (alto - lado) * 0.35, lado, lado, 0, 0, LADO, LADO);

    const webp = await exportar(lienzo, "image/webp");
    // Algunos navegadores no crean WebP y devuelven otro formato sin avisar.
    return webp.type === "image/webp" ? webp : await exportar(lienzo, "image/jpeg");
  } catch (causa) {
    throw new FotoIlegible("No se pudo leer la foto", { cause: causa });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function exportar(lienzo: HTMLCanvasElement, tipo: string) {
  return new Promise<Blob>((listo, fallo) => {
    lienzo.toBlob((blob) => (blob ? listo(blob) : fallo(new Error("Lienzo vacío"))), tipo, 0.85);
  });
}
