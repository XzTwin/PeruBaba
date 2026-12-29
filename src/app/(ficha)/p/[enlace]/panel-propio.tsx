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
import { PedirRevision } from "@/components/seguridad/pedir-revision";
import { Button, buttonVariants } from "@/components/ui/button";
import { DejarResena } from "@/components/ventas/dejar-resena";
import { ElegirComprador } from "@/components/ventas/elegir-comprador";
import { cambiarSituacion, eliminarPublicacion } from "@/lib/acciones/publicaciones";
import type { Situacion } from "@/lib/estados";
import { formatearPrecio } from "@/lib/formato";
import { rutaEditar } from "@/lib/rutas";
import { SIN_INTERNET } from "@/lib/sin-internet";
import { useCapa } from "@/lib/use-capa";
import { cn } from "@/lib/utils";
import type { SituacionVenta } from "@/lib/ventas";

const TITULOS: Record<Situacion, string> = {
  activa: "Es tu publicación",
  pausada: "Está en pausa",
  vendida: "Ya lo vendiste",
  retirada: "La retiramos",
};

/** A quién se lo vendió. `resenada` si ya le dejó su reseña. */
export type VentaPropia = {
  id: string;
  situacion: SituacionVenta;
  persona: string;
  resenada: boolean;
};

function explicar(situacion: Situacion, venta: VentaPropia | null, motivo: string | null) {
  if (situacion === "activa") return "Ya la pueden ver todos. Compártela para venderla más rápido.";
  if (situacion === "pausada") return "Nadie más la ve. Vuelve a ponerla a la venta cuando quieras.";
  if (situacion === "retirada") return motivo;
  if (venta?.situacion === "confirmada") return `Se lo vendiste a ${venta.persona}.`;
  if (venta?.situacion === "por-confirmar") return `Falta que ${venta.persona} confirme la compra.`;
  if (venta) return `${venta.persona} dice que no lo compró.`;
  return "Sale como vendida y ya no aparece al buscar.";
}

/** Lo que ve quien vende en lugar del botón para escribir. */
export function PanelPropio({
  codigo,
  ruta,
  situacion,
  motivo,
  venta,
  titulo,
  centimos,
}: {
  codigo: string;
  ruta: string;
  situacion: Situacion;
  /** Por qué la retiró un administrador. */
  motivo: string | null;
  venta: VentaPropia | null;
  titulo: string;
  centimos: number;
}) {
  const router = useRouter();
  const capa = useCapa("vender");
  const [ocupado, empezar] = useTransition();
  const vendida = situacion === "vendida";
  const cerrada = situacion === "retirada" || (vendida && venta?.situacion === "confirmada");

  /** Si la acción falla o no hay internet, lo dice. */
  function hacer(accion: () => Promise<{ ok: true } | typeof SIN_INTERNET>, alLograrlo: () => void) {
    empezar(async () => {
      const resultado = await accion().catch(() => SIN_INTERNET);
      if (resultado.ok) alLograrlo();
      else toast.error(resultado.mensaje);
    });
  }

  const pasarA = (nueva: "activa" | "pausada") =>
    hacer(
      () => cambiarSituacion(codigo, nueva),
      () =>
        void toast.success(
          nueva === "activa" ? "Está otra vez a la venta" : "En pausa: nadie más la ve",
        ),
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
      <h2 className="text-xl font-bold">{TITULOS[situacion]}</h2>
      <p className="mt-0.5 wrap-anywhere">{explicar(situacion, venta, motivo)}</p>
      {situacion === "retirada" && <PedirRevision />}

      <div className="mt-4 space-y-2.5 empty:hidden">
        {cerrada ? (
          vendida &&
          venta &&
          !venta.resenada && (
            <DejarResena venta={venta.id} persona={venta.persona.split(" ")[0]} className="w-full" />
          )
        ) : situacion === "activa" ? (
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
        {!cerrada && (
          <Button
            variant="outline"
            className="w-full px-4"
            disabled={ocupado}
            onClick={() => capa.abrir()}
          >
            <CheckCircleIcon aria-hidden weight="bold" />
            {!vendida
              ? "Marcar como vendida"
              : venta
                ? "Elegir a otra persona"
                : "Decir a quién se lo vendí"}
          </Button>
        )}
      </div>
      <ElegirComprador codigo={codigo} abierto={capa.valor !== null && !cerrada} cerrar={capa.cerrar} />

      <div className="mt-2 flex flex-wrap justify-between gap-x-5">
        {(situacion === "activa" || situacion === "pausada") && (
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
