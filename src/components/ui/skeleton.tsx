import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      data-slot="skeleton"
      className={cn("max-w-full animate-pulse rounded-lg bg-border", className)}
      {...props}
    />
  );
}

export { Skeleton };
