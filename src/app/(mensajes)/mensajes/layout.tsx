import { ChatCircleDotsIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Suspense } from "react";

import { EstadoVacio } from "@/components/estado-vacio";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { obtenerConversaciones } from "@/lib/datos/mensajes";
import { rutaEntrar } from "@/lib/rutas";
import { obtenerSesion } from "@/lib/sesion";

import { SinConversacion } from "../sin-conversacion";
import { ListaConversaciones } from "./lista-conversaciones";

/** En escritorio, la lista y la conversación van lado a lado. En el celular, una a la vez. */
export default function DisenoBandeja({ children }: LayoutProps<"/mensajes">) {
  return (
    <div className="flex flex-1 md:mx-auto md:w-full md:max-w-6xl md:px-8">
      <SinConversacion>
        <Suspense fallback={<Cargando />}>
          <Bandeja />
        </Suspense>
      </SinConversacion>
      {children}
    </div>
  );
}

async function Bandeja() {
  if (await obtenerSesion()) {
    return <ListaConversaciones inicial={await obtenerConversaciones()} alAbrir={new Date()} />;
  }
  return (
    <div className="contenedor pt-4 md:pt-10">
      <h1 className="text-3xl font-extrabold md:text-4xl">Mensajes</h1>
      <EstadoVacio
        Icono={ChatCircleDotsIcon}
        nivel="h2"
        titulo="Aquí verás tus conversaciones"
        className="py-12 md:py-20"
        accion={
          <Link
            href={rutaEntrar({ volver: "/mensajes", motivo: "mensajes" })}
            className={buttonVariants()}
          >
            Entrar
          </Link>
        }
      >
        <p>Entra para escribirle a quien vende y responder a quien quiere comprarte.</p>
      </EstadoVacio>
    </div>
  );
}

function Cargando() {
  return (
    <div role="status" aria-label="Cargando" className="w-full px-4 pt-4 md:w-88 md:px-0 md:pt-6">
      <Skeleton className="h-9 w-40" />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="mt-6 flex gap-4">
          <Skeleton className="size-16 shrink-0" />
          <div className="flex-1">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="mt-2.5 h-5 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}
