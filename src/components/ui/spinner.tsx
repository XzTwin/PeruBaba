import { CircleNotchIcon } from "@phosphor-icons/react/dist/ssr";

import { cn } from "@/lib/utils";

/** Decorativo: el texto del botón ya dice qué está pasando. */
function Spinner({ className }: { className?: string }) {
  return (
    <CircleNotchIcon
      aria-hidden
      weight="bold"
      data-slot="spinner"
      className={cn("size-6 animate-spin", className)}
    />
  );
}

export { Spinner };
