"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Aviso } from "@/components/aviso";
import { BotonImprimir } from "@/components/boton-imprimir";
import { HojaReclamo } from "@/components/hoja-reclamo";
import type { Presentada } from "@/lib/acciones/reclamos";
import { formatearFecha } from "@/lib/formato";

import { Formulario } from "./formulario";

/** El formulario y, cuando se envía, la hoja ya presentada en su lugar. */
export function Libro({ children }: { children: ReactNode }) {
  const [presentada, setPresentada] = useState<Presentada>();
  if (presentada) return <Constancia {...presentada} />;
  return (
    <>
      {children}
      <Formulario alPresentar={setPresentada} />
    </>
  );
}

function Constancia({ hoja, copia }: Presentada) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    titulo.current?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <Aviso tipo="exito" className="mt-6 print:hidden">
        <h2 ref={titulo} tabIndex={-1} className="text-lg font-bold outline-none">
          Recibimos tu {hoja.tipo}
        </h2>
        <p>Te respondemos a más tardar el {formatearFecha(hoja.responder_hasta)}.</p>
        <p className="mt-1">
          {copia ? (
            <>
              Te enviamos una copia a <strong className="wrap-anywhere">{hoja.correo}</strong>. Si no
              la ves, búscala en correo no deseado.
            </>
          ) : (
            "Guarda esta hoja: es tu constancia."
          )}
        </p>
      </Aviso>
      <div className="mt-5">
        <BotonImprimir>Imprimir o guardar en PDF</BotonImprimir>
      </div>
      <div className="mt-5">
        <HojaReclamo hoja={hoja} />
      </div>
      <Link
        href="/"
        className="mt-4 inline-flex min-h-11 items-center font-semibold text-marca-texto underline underline-offset-4 print:hidden"
      >
        Ir al inicio
      </Link>
    </>
  );
}
