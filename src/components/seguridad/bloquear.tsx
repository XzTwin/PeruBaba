"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { bloquear } from "@/lib/acciones/seguridad";
import { SIN_INTERNET } from "@/lib/sin-internet";

export type Persona = { id: string; nombre: string; bloqueada: boolean };

/** Bloquea o desbloquea y lo dice. */
export function useBloqueo({ id, nombre }: Pick<Persona, "id" | "nombre">, alCambiar?: () => void) {
  const [ocupado, empezar] = useTransition();
  const corto = nombre.split(" ")[0];
  return {
    ocupado,
    cambiar: (bloqueada: boolean) =>
      empezar(async () => {
        const resultado = await bloquear(id, bloqueada).catch(() => SIN_INTERNET);
        if (!resultado.ok) return void toast.error(resultado.mensaje);
        toast.success(bloqueada ? `Bloqueaste a ${corto}` : `Desbloqueaste a ${corto}`);
        alCambiar?.();
      }),
  };
}

export function ConfirmarBloqueo({
  persona,
  abierto,
  cerrar,
  alBloquear,
}: {
  persona: Persona;
  abierto: boolean;
  cerrar: () => void;
  alBloquear?: () => void;
}) {
  const nombre = persona.nombre.split(" ")[0];
  const { ocupado, cambiar } = useBloqueo(persona, () => {
    cerrar();
    alBloquear?.();
  });
  return (
    <AlertDialog open={abierto} onOpenChange={(abre) => !abre && cerrar()}>
      <AlertDialogContent>
        <AlertDialogTitle>¿Bloquear a {nombre}?</AlertDialogTitle>
        <AlertDialogDescription>
          Ya no podrán escribirse. No le avisaremos a {nombre}, y lo puedes deshacer cuando quieras.
        </AlertDialogDescription>
        <div className="mt-6 grid gap-2.5">
          <Button disabled={ocupado} onClick={() => cambiar(true)}>
            {ocupado && <Spinner />}
            Sí, bloquear
          </Button>
          <Button variant="outline" disabled={ocupado} onClick={cerrar}>
            No
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function BotonDesbloquear({
  persona,
  alDesbloquear,
}: {
  persona: Pick<Persona, "id" | "nombre">;
  alDesbloquear?: () => void;
}) {
  const { ocupado, cambiar } = useBloqueo(persona, alDesbloquear);
  return (
    <Button
      variant="outline"
      size="sm"
      aria-label={`Desbloquear a ${persona.nombre}`}
      disabled={ocupado}
      onClick={() => cambiar(false)}
    >
      Desbloquear
    </Button>
  );
}
