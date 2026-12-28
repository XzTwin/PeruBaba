"use client";

import { useSinLeer } from "@/lib/chat/conexion";
import { cn } from "@/lib/utils";

/** Cuántos mensajes le faltan leer. Va al lado de «Mensajes» en los menús. */
export function ContadorSinLeer({ className }: { className?: string }) {
  return <SinLeer cuantos={useSinLeer()} className={className} />;
}

export function SinLeer({ cuantos, className }: { cuantos: number; className?: string }) {
  if (cuantos === 0) return null;
  return (
    <span
      className={cn(
        "flex h-5.5 min-w-5.5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground tabular-nums",
        className,
      )}
    >
      {cuantos > 99 ? "99+" : cuantos}
      <span className="sr-only"> sin leer</span>
    </span>
  );
}
