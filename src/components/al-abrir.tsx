"use client";

import { useEffect, useState, type ComponentType } from "react";

import { Button } from "./ui/button";
import { DialogTitle } from "./ui/dialog";
import { Skeleton } from "./ui/skeleton";

/**
 * El contenido de una ventana que casi nadie abre: se descarga recién al abrirla, no con la página.
 * No usa `next/dynamic` porque, sin internet, ese cambia toda la pantalla por un error.
 */
export function alAbrir<Props extends object>(pedir: () => Promise<ComponentType<Props>>) {
  let descargado: ComponentType<Props> | undefined;

  return function AlAbrir(props: Props) {
    const [Contenido, setContenido] = useState(() => descargado);
    const [fallo, setFallo] = useState(false);

    useEffect(() => {
      if (Contenido || fallo) return;
      let sigue = true;
      pedir().then(
        (nuevo) => {
          descargado = nuevo;
          if (sigue) setContenido(() => nuevo);
        },
        () => sigue && setFallo(true),
      );
      return () => void (sigue = false);
    }, [Contenido, fallo]);

    if (Contenido) return <Contenido {...props} />;
    if (fallo) {
      return (
        <>
          <DialogTitle>No se pudo abrir</DialogTitle>
          <p className="mt-2">Revisa tu internet y vuelve a intentar.</p>
          <Button className="mt-6" onClick={() => setFallo(false)}>
            Intentar otra vez
          </Button>
        </>
      );
    }
    return (
      <div role="status">
        <DialogTitle className="sr-only">Un momento…</DialogTitle>
        <Skeleton className="h-7 w-3/5" />
        <Skeleton className="mt-5 h-72" />
      </div>
    );
  };
}
