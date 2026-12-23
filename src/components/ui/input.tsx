import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Mismo aspecto para campos de texto y listas. */
const estiloCampo =
  "h-13.5 w-full min-w-0 rounded-lg border-[1.5px] border-input bg-background px-4 text-[1.125rem] transition-colors placeholder:text-muted-foreground hover:border-foreground focus-visible:border-ring focus-visible:outline-offset-0 disabled:opacity-55 aria-invalid:border-destructive aria-invalid:bg-error-suave";

function Input({ className, ...props }: ComponentProps<"input">) {
  return <input data-slot="input" className={cn(estiloCampo, className)} {...props} />;
}

export { Input, estiloCampo };
