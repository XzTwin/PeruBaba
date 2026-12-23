"use client";

import { WifiSlashIcon } from "@phosphor-icons/react";
import { useOffline } from "next/offline";

/** Next.js reintenta solo lo que quedó pendiente cuando vuelve la conexión. */
export function AvisoSinInternet() {
  const sinInternet = useOffline();

  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50">
      {sinInternet && (
        <p className="flex min-h-15 items-center justify-center gap-2.5 bg-foreground px-4 py-3 font-semibold text-background animate-aparecer md:min-h-18">
          <WifiSlashIcon aria-hidden weight="bold" className="size-5 shrink-0" />
          Te quedaste sin internet. Seguimos apenas vuelva.
        </p>
      )}
    </div>
  );
}
