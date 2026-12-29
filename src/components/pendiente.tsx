import type { ReactNode } from "react";

/** Algo que le toca hacer a quien mira. */
export const Pendiente = ({ children }: { children: ReactNode }) => (
  <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-foreground">
    {children}
  </span>
);
