import { StarIcon } from "@phosphor-icons/react/dist/ssr";

import { cn } from "@/lib/utils";

/** Las cinco, con las ganadas pintadas. */
export function Estrellas({ cuantas, className }: { cuantas: number; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 text-estrella", className)}>
      <span className="sr-only">
        {cuantas} de 5 {cuantas === 1 ? "estrella" : "estrellas"}
      </span>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} aria-hidden weight={n <= cuantas ? "fill" : "regular"} className="size-4.5" />
      ))}
    </span>
  );
}
