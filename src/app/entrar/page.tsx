import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { MarcoEntrada } from "@/components/marco-entrada";
import { Skeleton } from "@/components/ui/skeleton";
import { googleEstaActivo } from "@/lib/datos/entrada";
import { esNavegadorIntegrado } from "@/lib/navegador-integrado";
import { leerMotivo, rutaBienvenida, rutaInterna } from "@/lib/rutas";
import { obtenerMiPerfil, obtenerSesion } from "@/lib/sesion";

import { FormularioEntrar } from "./formulario-entrar";

export const metadata: Metadata = { title: "Entrar" };

const AVISOS: Record<string, string> = {
  google: "No terminaste de entrar con Google. Vuelve a intentar o usa tu correo.",
  enlace: "Ese enlace ya no sirve. Escribe tu correo y te enviamos un código.",
};

export default function Entrar({ searchParams }: PageProps<"/entrar">) {
  return (
    <MarcoEntrada atras>
      <Suspense fallback={<Cargando />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </MarcoEntrada>
  );
}

async function Contenido({ searchParams }: Pick<PageProps<"/entrar">, "searchParams">) {
  const { volver, motivo, error } = await searchParams;
  const destino = rutaInterna(volver);
  // Quien entró pero no completó su perfil todavía no puede hacer lo que vino a hacer.
  if (await obtenerSesion()) redirect((await obtenerMiPerfil()) ? destino : rutaBienvenida(destino));

  const userAgent = (await headers()).get("user-agent") ?? "";
  const google = !(await googleEstaActivo())
    ? "inactivo"
    : esNavegadorIntegrado(userAgent)
      ? "bloqueado"
      : "activo";

  return (
    <FormularioEntrar
      volver={destino}
      motivo={leerMotivo(motivo)}
      google={google}
      aviso={typeof error === "string" ? AVISOS[error] : undefined}
    />
  );
}

function Cargando() {
  return (
    <div role="status" aria-label="Cargando">
      <Skeleton className="h-10 w-4/5" />
      <Skeleton className="mt-7 h-13 rounded-full" />
      <Skeleton className="mt-20 h-6 w-32" />
      <Skeleton className="mt-9 h-13.5" />
      <Skeleton className="mt-6 h-13 rounded-full" />
    </div>
  );
}
