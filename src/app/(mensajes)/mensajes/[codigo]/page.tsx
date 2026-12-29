import type { Metadata, Viewport } from "next";
import { notFound, redirect } from "next/navigation";
import { cache, Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { clavesDePush } from "@/lib/avisos/entorno";
import { obtenerConversacion } from "@/lib/datos/mensajes";
import { rutaConversacion, rutaEntrar } from "@/lib/rutas";
import { obtenerMiPerfil, obtenerSesion } from "@/lib/sesion";

import { Conversacion } from "./conversacion";

type Props = PageProps<"/mensajes/[codigo]">;

// Con el teclado abierto se achica la conversación: el último mensaje no queda tapado.
export const viewport: Viewport = { interactiveWidget: "resizes-content" };

const buscar = cache(async (codigo: string) => {
  const sesion = await obtenerSesion();
  if (!sesion) redirect(rutaEntrar({ volver: rutaConversacion(codigo), motivo: "mensajes" }));
  const encontrada = await obtenerConversacion(codigo, sesion.id);
  return encontrada && { ...encontrada, yo: sesion.id };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const encontrada = await buscar((await params).codigo);
  return { title: encontrada ? `Chat con ${encontrada.conversacion.persona.nombre}` : "Mensajes" };
}

export default function PaginaConversacion({ params }: Props) {
  return (
    <div className="flex h-dvh min-w-0 flex-1 flex-col md:sticky md:top-18 md:h-[calc(100dvh-4.5rem)] md:border-l">
      <Suspense fallback={<Cargando />}>
        <Contenido params={params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: Pick<Props, "params">) {
  const encontrada = await buscar((await params).codigo);
  if (!encontrada) notFound();
  return (
    <Conversacion
      {...encontrada}
      suspendida={Boolean((await obtenerMiPerfil())?.suspendido_en)}
      alAbrir={new Date()}
      claveAvisos={clavesDePush()?.publica ?? null}
    />
  );
}

function Cargando() {
  return (
    <div role="status" aria-label="Cargando" className="flex flex-1 flex-col">
      <div className="flex h-15 items-center gap-3 px-4">
        <Skeleton className="size-10 rounded-full" />
        <Skeleton className="h-6 w-40" />
      </div>
      <div className="flex h-18 items-center gap-3 border-y px-4">
        <Skeleton className="size-13 shrink-0" />
        <Skeleton className="h-6 w-52" />
      </div>
      <div className="flex flex-1 flex-col justify-end gap-3 p-4">
        <Skeleton className="h-11 w-3/5 rounded-2xl" />
        <Skeleton className="h-11 w-2/5 self-end rounded-2xl" />
        <Skeleton className="mt-6 h-12 rounded-full" />
      </div>
    </div>
  );
}
