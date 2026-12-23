import { StarIcon } from "@phosphor-icons/react/dist/ssr";

import { describirResenas } from "@/lib/formato";

export function ResumenResenas({
  promedio,
  total,
  vacio,
}: {
  promedio: number | null;
  total: number;
  /** Qué decir cuando todavía no hay reseñas. */
  vacio: string;
}) {
  if (promedio === null || total === 0) return <p className="text-muted-foreground">{vacio}</p>;

  return (
    <p className="flex items-center gap-1.5">
      <StarIcon aria-hidden weight="fill" className="size-5 text-estrella" />
      <span className="sr-only">{describirResenas(promedio, total)}</span>
      <span aria-hidden>
        <strong className="font-heading text-lg">{promedio.toFixed(1)}</strong>{" "}
        <span className="text-muted-foreground">
          ({total} {total === 1 ? "reseña" : "reseñas"})
        </span>
      </span>
    </p>
  );
}
