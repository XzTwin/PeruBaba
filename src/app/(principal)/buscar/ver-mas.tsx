"use client";

import Link, { useLinkStatus } from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/** Alarga la lista sin mover a la persona de donde está. */
export function VerMas({ ruta }: { ruta: string }) {
  return (
    <p className="mt-10 text-center">
      <Link
        href={ruta}
        replace
        scroll={false}
        prefetch={false}
        className={buttonVariants({ variant: "outline" })}
      >
        <Girando />
        Ver más
      </Link>
    </p>
  );
}

const Girando = () => useLinkStatus().pending && <Spinner />;
