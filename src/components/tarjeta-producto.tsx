import Image from "next/image";
import Link from "next/link";

import type { Resumen } from "@/lib/datos/publicaciones";
import { buscarEstado } from "@/lib/estados";
import { rutaPublicacion } from "@/lib/rutas";
import { cn } from "@/lib/utils";

import { EtiquetaPrecio } from "./etiqueta-precio";

export function TarjetaProducto({
  publicacion,
  nivel: Titulo = "h3",
  primera = false,
}: {
  publicacion: Resumen;
  nivel?: "h2" | "h3";
  /** Para las que se ven sin deslizar: su foto se carga de inmediato. */
  primera?: boolean;
}) {
  const { titulo, centimos, datos, distrito, estado, situacion, portada } = publicacion;
  const enVenta = situacion === "activa";
  return (
    <article className="@container relative">
      <Image
        src={portada}
        alt=""
        width={400}
        height={484}
        unoptimized
        loading={primera ? "eager" : "lazy"}
        className={cn(
          "aspect-[1/1.21] w-full rounded-[1.125rem] bg-muted object-cover",
          !enVenta && "opacity-60",
        )}
      />
      {!enVenta && (
        <p className="absolute top-2.5 left-2.5 rounded-full bg-foreground px-3 py-1 text-sm font-bold text-background">
          {situacion === "vendida" ? "Vendido" : "En pausa"}
        </p>
      )}
      <EtiquetaPrecio
        centimos={centimos}
        className={cn(
          "relative -mt-[1.8rem]",
          // «S/ 250,000» no entra en una tarjeta angosta con la letra grande.
          centimos >= 100_000_00 && "[--etiqueta:min(2.25rem,25cqi)]",
        )}
      />
      <Titulo className="mt-0.5 font-sans text-base leading-tight font-semibold text-wrap">
        {/* Toda la tarjeta se puede tocar, pero el lector de pantalla lee un solo enlace. */}
        <Link
          href={rutaPublicacion(publicacion)}
          className="line-clamp-2 after:absolute after:inset-0 after:rounded-[1.125rem] focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
        >
          {titulo}
        </Link>
      </Titulo>
      <p className="mt-1 text-sm leading-snug text-muted-foreground">
        <span className="block truncate">{distrito}</span>
        <span className="block">{[...datos, buscarEstado(estado).nombre].join(" · ")}</span>
      </p>
    </article>
  );
}
