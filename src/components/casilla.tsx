import type { ComponentProps } from "react";

/** Una casilla para marcar. Se toca en cualquier parte del texto. */
export const Casilla = ({ children, ...props }: Omit<ComponentProps<"input">, "type" | "className">) => (
  <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1.5">
    <input type="checkbox" className="size-5.5 shrink-0 accent-primary" {...props} />
    {children}
  </label>
);
