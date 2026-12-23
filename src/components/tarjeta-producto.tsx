import Image from "next/image";

import { EtiquetaPrecio } from "./etiqueta-precio";

export type Producto = {
  titulo: string;
  centimos: number;
  distrito: string;
  estado: string;
  foto: string;
};

export function TarjetaProducto({
  titulo,
  centimos,
  distrito,
  estado,
  foto,
  primera = false,
}: Producto & {
  /** Para las que se ven sin deslizar: su foto se carga de inmediato. */
  primera?: boolean;
}) {
  return (
    <article>
      <Image
        src={foto}
        alt=""
        width={400}
        height={484}
        unoptimized
        loading={primera ? "eager" : "lazy"}
        className="aspect-[1/1.21] w-full rounded-[1.125rem] bg-muted object-cover"
      />
      <EtiquetaPrecio centimos={centimos} className="relative -mt-[1.8rem]" />
      <h3 className="mt-0.5 font-sans text-base leading-tight font-semibold">{titulo}</h3>
      <p className="mt-1 text-sm leading-snug text-muted-foreground">
        <span className="block truncate">{distrito}</span>
        <span className="block">{estado}</span>
      </p>
    </article>
  );
}
