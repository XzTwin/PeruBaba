import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { estiloCampo } from "./input";

/**
 * Lista nativa del sistema: en el celular abre el selector que la persona ya
 * conoce, funciona con teclado y lector de pantalla, y no pesa nada.
 */
function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        data-slot="native-select"
        className={cn(estiloCampo, "appearance-none truncate pr-12", className)}
        {...props}
      />
      <CaretDownIcon
        aria-hidden
        weight="bold"
        className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2"
      />
    </div>
  );
}

export { NativeSelect };
