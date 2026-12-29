import type { ReactNode } from "react";

/** Una opción a todo el ancho, para elegir una sola de una lista corta. */
export function FilaOpcion({
  nombre,
  valor,
  titulo,
  detalle,
  dibujo,
  marcada,
  apagada,
}: {
  nombre: string;
  valor: string;
  titulo: string;
  detalle?: string;
  dibujo?: ReactNode;
  /** Si viene elegida. */
  marcada?: boolean;
  apagada?: boolean;
}) {
  return (
    <label className="flex min-h-13 cursor-pointer items-center gap-3 rounded-xl border-[1.5px] border-input px-4 py-2 has-checked:border-primary has-checked:bg-accent has-disabled:cursor-default has-disabled:opacity-60 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
      <input
        type="radio"
        name={nombre}
        value={valor}
        defaultChecked={marcada && !apagada}
        disabled={apagada}
        className="peer sr-only"
      />
      {dibujo}
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block font-semibold wrap-anywhere">{titulo}</span>
        {detalle && <span className="block text-sm text-muted-foreground">{detalle}</span>}
      </span>
      <span
        aria-hidden
        className="size-6 shrink-0 rounded-full border-2 border-input peer-checked:border-7 peer-checked:border-primary"
      />
    </label>
  );
}
