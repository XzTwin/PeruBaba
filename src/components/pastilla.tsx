import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export const estiloPastilla =
  "flex min-h-11 items-center rounded-full border-[1.5px] border-input px-4 transition-colors hover:border-foreground";

/** Una opción que se marca con un toque. */
export function Pastilla({
  tipo,
  nombre,
  marcada,
  alMarcar,
  className,
  children,
}: {
  tipo: "radio" | "checkbox";
  nombre?: string;
  marcada: boolean;
  alMarcar: (marcada: boolean) => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label
      className={cn(
        estiloPastilla,
        "relative cursor-pointer has-checked:border-primary has-checked:bg-accent has-checked:font-bold has-checked:text-accent-foreground has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
        className,
      )}
    >
      <input
        type={tipo}
        name={nombre}
        checked={marcada}
        onChange={(evento) => alMarcar(evento.target.checked)}
        className="sr-only"
      />
      {children}
    </label>
  );
}
