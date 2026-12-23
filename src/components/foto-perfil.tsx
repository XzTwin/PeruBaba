import Image from "next/image";

import { iniciales } from "@/lib/formato";
import { cn } from "@/lib/utils";

// Sin verde: en esta app el verde significa "Verificado".
const TONOS = [
  "bg-[#fbe9f1] text-[#8f0d4c]",
  "bg-[#fdf1da] text-[#5c4310]",
  "bg-[#ede8f7] text-[#4a3570]",
  "bg-[#e2eff6] text-[#1f4a5f]",
  "bg-[#f0e9e1] text-[#4f4033]",
];

const tonoDe = (texto: string) =>
  TONOS[[...texto].reduce((suma, letra) => suma + letra.charCodeAt(0), 0) % TONOS.length];

/** Foto o, si no hay, las iniciales sobre un color que siempre es el mismo. */
export function FotoPerfil({
  nombre,
  url,
  className,
}: {
  nombre: string;
  url: string | null;
  /** Define el tamaño: "size-18 text-2xl" */
  className?: string;
}) {
  if (url) {
    return (
      <Image
        src={url}
        alt={`Foto de ${nombre}`}
        width={320}
        height={320}
        unoptimized
        className={cn("shrink-0 rounded-full bg-muted object-cover", className)}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-heading font-bold select-none",
        tonoDe(nombre),
        className,
      )}
    >
      {iniciales(nombre) || "?"}
    </span>
  );
}
