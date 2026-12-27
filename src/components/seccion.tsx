import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { ReactNode } from "react";

import { CuadriculaCargando } from "./cuadricula";

export function Seccion({
  titulo,
  bajada,
  verTodo,
  children,
}: {
  titulo: string;
  bajada?: ReactNode;
  verTodo?: string;
  children: ReactNode;
}) {
  return (
    <section className="contenedor mt-9 md:mt-12">
      <div className="mb-4 md:mb-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl leading-tight font-extrabold md:text-3xl">{titulo}</h2>
          {verTodo && (
            <Link
              href={verTodo}
              aria-label={`Ver todo: ${titulo}`}
              className="-my-2 flex min-h-11 shrink-0 items-center gap-1 font-heading font-bold text-marca-texto"
            >
              Ver todo
              <CaretRightIcon aria-hidden weight="bold" className="size-4" />
            </Link>
          )}
        </div>
        {bajada}
      </div>
      {children}
    </section>
  );
}

export function SeccionCargando({ titulo, cantidad }: { titulo: string; cantidad: number }) {
  return (
    <Seccion titulo={titulo}>
      <CuadriculaCargando cantidad={cantidad} />
    </Seccion>
  );
}
