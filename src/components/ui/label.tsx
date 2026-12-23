import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

function Label({ className, ...props }: ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn("block font-heading text-[1.125rem] font-bold", className)}
      {...props}
    />
  );
}

export { Label };
