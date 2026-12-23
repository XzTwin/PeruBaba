"use client";

import { MARCA } from "@/lib/marca";

import { fuentes } from "./fuentes";
import "./globals.css";

/** Último recurso: aparece solo si falla hasta el marco de la página. */
export default function ErrorGeneral({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="es-PE" className={fuentes}>
      <body className="flex flex-col items-center justify-center px-6 text-center">
        <title>{`Algo falló · ${MARCA.nombre}`}</title>
        <h1 className="text-2xl font-bold">No pudimos abrir {MARCA.nombre}</h1>
        <p className="mt-2 max-w-sm text-muted-foreground">
          El problema es nuestro, no tuyo. Espera unos segundos y vuelve a intentar.
        </p>
        <button
          type="button"
          onClick={retry}
          className="mt-6 h-13 rounded-full bg-primary px-6 text-lg font-bold text-primary-foreground"
        >
          Reintentar
        </button>
      </body>
    </html>
  );
}
