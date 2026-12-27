import { WhatsappLogoIcon } from "@phosphor-icons/react/dist/ssr";

import { URL_SITIO } from "@/lib/marca";
import { cn } from "@/lib/utils";

import { buttonVariants } from "./ui/button";

/** Abre WhatsApp con el mensaje escrito. Falta solo elegir a quién enviarlo. */
export function BotonWhatsApp({
  mensaje,
  ruta,
  className,
}: {
  mensaje: string;
  ruta: string;
  className?: string;
}) {
  const texto = `${mensaje}\n${new URL(ruta, URL_SITIO)}`;
  return (
    <a
      href={`https://wa.me/?text=${encodeURIComponent(texto)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonVariants(), className)}
    >
      <WhatsappLogoIcon aria-hidden weight="fill" />
      Compartir por WhatsApp
    </a>
  );
}
