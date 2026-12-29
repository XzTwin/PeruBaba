"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { borrarCuenta } from "@/lib/acciones/cuenta";
import { salirDeEsteEquipo } from "@/lib/salir";
import { SIN_INTERNET } from "@/lib/sin-internet";

const ROJO = "bg-destructive hover:bg-destructive/90";

export function BorrarCuenta() {
  const [abierto, setAbierto] = useState(false);
  const [borrando, empezar] = useTransition();

  const borrar = () =>
    empezar(async () => {
      const resultado = await borrarCuenta().catch(() => SIN_INTERNET);
      if (resultado.ok) await salirDeEsteEquipo("Borramos tu cuenta");
      else toast.error(resultado.mensaje);
    });

  return (
    <>
      <Button className={`mt-7 ${ROJO}`} onClick={() => setAbierto(true)}>
        Borrar mi cuenta
      </Button>
      <AlertDialog open={abierto} onOpenChange={(abre) => !borrando && setAbierto(abre)}>
        <AlertDialogContent>
          <AlertDialogTitle>¿Borrar tu cuenta?</AlertDialogTitle>
          <AlertDialogDescription>Es para siempre: no podremos recuperarla.</AlertDialogDescription>
          <div className="mt-6 grid gap-2.5">
            <Button className={ROJO} disabled={borrando} onClick={borrar}>
              {borrando && <Spinner />}
              {borrando ? "Borrando…" : "Sí, borrar mi cuenta"}
            </Button>
            <Button variant="outline" disabled={borrando} onClick={() => setAbierto(false)}>
              No, conservarla
            </Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
