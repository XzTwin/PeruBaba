import { cn } from "@/lib/utils";
import { MARCA } from "@/lib/marca";

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-heading text-[1.625rem] leading-none font-extrabold tracking-[-0.01em] text-primary",
        className,
      )}
    >
      {MARCA.nombre}
    </span>
  );
}
