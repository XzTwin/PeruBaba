import { CheckCircleIcon, LightbulbIcon, WarningCircleIcon } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const TIPOS = {
  consejo: { Icono: LightbulbIcon, estilo: "bg-aviso text-aviso-tinta", rol: undefined },
  exito: { Icono: CheckCircleIcon, estilo: "animate-aparecer bg-hoja-suave text-hoja", rol: "status" },
  error: { Icono: WarningCircleIcon, estilo: "animate-aparecer bg-error-suave text-destructive", rol: "alert" },
} as const;

/** Franja de color con un consejo, una confirmación o un error. */
export function Aviso({
  tipo = "consejo",
  children,
  className,
}: {
  tipo?: keyof typeof TIPOS;
  children: ReactNode;
  className?: string;
}) {
  const { Icono, estilo, rol } = TIPOS[tipo];
  return (
    <div
      role={rol}
      className={cn("flex gap-3 rounded-lg px-4 py-3.5", estilo, className)}
    >
      <Icono aria-hidden weight="fill" className="mt-0.5 size-6 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
