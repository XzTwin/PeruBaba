import { cn } from "@/lib/utils";

/** El trazo viene de la base, no de la librería de íconos. */
export function IconoCategoria({ trazo, className }: { trazo: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 256 256" fill="currentColor" className={cn("size-8", className)}>
      <path d={trazo} />
    </svg>
  );
}
