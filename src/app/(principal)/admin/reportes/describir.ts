import type { Reporte } from "@/lib/datos/administrar";

/** «Mesa de madera», de Rosa Quispe */
export function describirReporte({ tipo, nombre, copia }: Pick<Reporte, "tipo" | "nombre" | "copia">) {
  if (tipo === "publicacion") {
    return copia?.titulo ? `«${copia.titulo}», de ${nombre}` : `Una publicación de ${nombre}`;
  }
  if (tipo === "chat") return `Chat con ${nombre}`;
  return tipo === "resena" ? `Reseña que escribió ${nombre}` : nombre;
}

export function describirMedida({ medida, tipo }: Pick<Reporte, "medida" | "tipo">) {
  if (medida === "suspender") return "Se suspendió la cuenta";
  if (medida === "retirar") return tipo === "resena" ? "Se retiró la reseña" : "Se retiró la publicación";
  return "No hizo falta hacer nada";
}
