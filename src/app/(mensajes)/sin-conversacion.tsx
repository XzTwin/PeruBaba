"use client";

import { useParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";

const ESCONDIDO = "hidden md:contents";

/** Lo que en el celular se esconde al abrir una conversación. En escritorio se ve siempre. */
export function SinConversacion({ children }: { children: ReactNode }) {
  return (
    // La única pantalla que no conoce sus datos por adelantado es la de una conversación.
    <Suspense fallback={<div className={ESCONDIDO}>{children}</div>}>
      <SegunLaRuta>{children}</SegunLaRuta>
    </Suspense>
  );
}

function SegunLaRuta({ children }: { children: ReactNode }) {
  return <div className={useParams().codigo ? ESCONDIDO : "contents"}>{children}</div>;
}
