import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";

/** Atributos para que el lector de pantalla lea la ayuda y el error del campo. */
export function describir(id: string, { ayuda, error }: { ayuda?: boolean; error?: string }) {
  const partes = [error && `${id}-error`, ayuda && `${id}-ayuda`].filter(Boolean);
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": partes.length ? partes.join(" ") : undefined,
  };
}

export function Campo({
  id,
  etiqueta,
  ayuda,
  error,
  children,
}: {
  id: string;
  etiqueta: string;
  ayuda?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <Label htmlFor={id}>{etiqueta}</Label>
      {ayuda && (
        <p id={`${id}-ayuda`} className="mt-1 text-sm text-muted-foreground">
          {ayuda}
        </p>
      )}
      <div className="mt-2">{children}</div>
      <ErrorDeCampo id={id} mensaje={error} />
    </div>
  );
}

export function ErrorDeCampo({ id, mensaje }: { id: string; mensaje?: string }) {
  return (
    <div id={`${id}-error`} role="alert">
      {mensaje && (
        <p className="mt-2 flex animate-aparecer gap-2 font-semibold text-destructive">
          <WarningCircleIcon aria-hidden weight="fill" className="mt-0.5 size-5 shrink-0" />
          {mensaje}
        </p>
      )}
    </div>
  );
}
