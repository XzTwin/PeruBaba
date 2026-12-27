"use client";

import {
  ArrowCounterClockwiseIcon,
  CheckCircleIcon,
  PauseIcon,
  PencilSimpleIcon,
  TrashIcon,
} from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { BotonWhatsApp } from "@/components/boton-whatsapp";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { cambiarSituacion, eliminarPublicacion } from "@/lib/acciones/publicaciones";
import type { Situacion } from "@/lib/estados";
import { formatearPrecio } from "@/lib/formato";
import { rutaEditar } from "@/lib/rutas";
import { cn } from "@/lib/utils";

const TEXTOS: Record<Situacion, { titulo: string; explica: string; alCambiar: string }> = {
  activa: {
    titulo: "Es tu publicación",
    explica: "Ya la pueden ver todos. Compártela para venderla más rápido.",
    alCambiar: "Está otra vez a la venta",
  },
  pausada: {
    titulo: "Está en pausa",
    explica: "Nadie más la ve. Vuelve a ponerla a la venta cuando quieras.",
    alCambiar: "En pausa: nadie más la ve",
  },
  vendida: {
    titulo: "Ya la vendiste",
    explica: "Sale como vendida y ya no aparece al buscar.",
    alCambiar: "¡Felicitaciones por tu venta!",
  },
};

/** Lo que ve quien vende en lugar del botón para escribir. */
export function PanelPropio({
  codigo,
  ruta,
  situacion,
  titulo,
  centimos,
}: {
  codigo: string;
  ruta: string;
  situacion: Situacion;
  titulo: string;
  centimos: number;
}) {
  const router = useRouter();
  const [ocupado, empezar] = useTransition();

  /** Si la acción falla o no hay internet, lo dice. */
  function hacer(accion: () => Promise<{ ok: boolean }>, alLograrlo: () => void) {
    empezar(async () => {
      const { ok } = await accion().catch(() => ({ ok: false }));
      if (ok) alLograrlo();
      else toast.error("No se pudo. Revisa tu internet y vuelve a intentar.");
    });
  }

  const pasarA = (nueva: Situacion) =>
    hacer(
      () => cambiarSituacion(codigo, nueva),
      () => void toast.success(TEXTOS[nueva].alCambiar),
    );

  const eliminar = () =>
    hacer(
      () => eliminarPublicacion(codigo),
      () => {
        toast.success("Eliminamos tu publicación");
        router.replace("/perfil");
      },
    );

  return (
    <section className="mt-6 rounded-2xl bg-secondary p-5">
      <h2 className="text-xl font-bold">{TEXTOS[situacion].titulo}</h2>
      <p className="mt-0.5">{TEXTOS[situacion].explica}</p>

      <div className="mt-4 space-y-2.5">
        {situacion === "activa" ? (
          <BotonWhatsApp
            mensaje={`Vendo: ${titulo} por ${formatearPrecio(centimos)}`}
            ruta={ruta}
            className="w-full px-4"
          />
        ) : (
          <Button className="w-full px-4" disabled={ocupado} onClick={() => pasarA("activa")}>
            <ArrowCounterClockwiseIcon aria-hidden weight="bold" />
            Volver a ponerla a la venta
          </Button>
        )}
        {situacion !== "vendida" && (
          <Button
            variant="outline"
            className="w-full px-4"
            disabled={ocupado}
            onClick={() => pasarA("vendida")}
          >
            <CheckCircleIcon aria-hidden weight="bold" />
            Marcar como vendida
          </Button>
        )}
      </div>

      <div className="mt-2 flex flex-wrap justify-between gap-x-5">
        {situacion !== "vendida" && (
          <Link
            href={rutaEditar(codigo)}
            className={buttonVariants({ variant: "link", size: "texto" })}
          >
            <PencilSimpleIcon aria-hidden weight="bold" />
            Editar
          </Link>
        )}
        {situacion === "activa" && (
          <Button
            variant="link"
            size="texto"
            disabled={ocupado}
            onClick={() => pasarA("pausada")}
          >
            <PauseIcon aria-hidden weight="bold" />
            Pausar
          </Button>
        )}
        <AlertDialog>
          <AlertDialogTrigger
            className={cn(buttonVariants({ variant: "link", size: "texto" }), "text-destructive")}
            disabled={ocupado}
          >
            <TrashIcon aria-hidden weight="bold" />
            Eliminar
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>¿Eliminar «{titulo}»?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borran también sus fotos y no se puede recuperar.
              {situacion === "activa" && " Si solo quieres esconderla un tiempo, ponla en pausa."}
            </AlertDialogDescription>
            <div className="mt-6 grid gap-2.5">
              <AlertDialogClose
                render={<Button className="bg-destructive hover:bg-destructive/90" />}
                onClick={eliminar}
              >
                Sí, eliminar
              </AlertDialogClose>
              <AlertDialogClose render={<Button variant="outline" />}>No, conservarla</AlertDialogClose>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </section>
  );
}
