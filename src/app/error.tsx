"use client";

import { WrenchIcon } from "@phosphor-icons/react";
import { useEffect } from "react";

import { EstadoVacio } from "@/components/estado-vacio";
import { Button } from "@/components/ui/button";

/** Para las pantallas sin barra. `(principal)/error.tsx` usa esta misma dentro de su marco. */
export default function ErrorDePantalla({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="contenedor py-14 md:py-24">
      <EstadoVacio
        Icono={WrenchIcon}
        titulo="No pudimos cargar esto"
        accion={<Button onClick={retry}>Reintentar</Button>}
      >
        <p>El problema es nuestro, no tuyo. Espera unos segundos y vuelve a intentar.</p>
      </EstadoVacio>
    </div>
  );
}
