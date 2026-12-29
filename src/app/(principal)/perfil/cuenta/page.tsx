import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BotonAtras } from "@/components/boton-atras";
import { Skeleton } from "@/components/ui/skeleton";
import { exigirPerfil } from "@/lib/sesion";

import { BorrarCuenta } from "./borrar-cuenta";

export const metadata: Metadata = { title: "Borrar mi cuenta" };

export default function PaginaCuenta() {
  return (
    <div className="contenedor max-w-xl pt-4 md:pt-12">
      <div className="flex items-center gap-1">
        <BotonAtras href="/perfil" />
        <h1 className="text-3xl leading-tight font-extrabold">Borrar mi cuenta</h1>
      </div>
      <p className="mt-4 text-lg">Si la borras, en ese momento desaparecen:</p>
      <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-muted-foreground">
        <li>Tu perfil, tus fotos y tus publicaciones.</li>
        <li>Tus ventas, tus compras y tus favoritos.</li>
        <li>Tus chats. La otra persona también deja de verlos.</li>
        <li>
          Tu nombre y lo que contaste en las reseñas que escribiste. Solo se quedan las estrellas.
        </li>
      </ul>
      <p className="mt-4">
        Si algún día quieres volver, puedes crear otra cuenta con el mismo correo.{" "}
        <Link
          href="/privacidad#cuanto-tiempo"
          className="font-semibold text-marca-texto underline underline-offset-4"
        >
          Qué guardamos después
        </Link>
      </p>
      <Suspense fallback={<Skeleton className="mt-7 h-13 w-52 rounded-full" />}>
        <Boton />
      </Suspense>
    </div>
  );
}

async function Boton() {
  await exigirPerfil("/perfil/cuenta", "perfil");
  return <BorrarCuenta />;
}
