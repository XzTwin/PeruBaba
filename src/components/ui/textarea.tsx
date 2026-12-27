import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { estiloCampo } from "./input";

/** Crece con lo que se escribe. */
function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(estiloCampo, "block field-sizing-content h-auto min-h-28 py-3", className)}
      {...props}
    />
  );
}

export { Textarea };
