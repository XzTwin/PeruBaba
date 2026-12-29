"use client";

import { alAbrir } from "@/components/al-abrir";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { TipoReporte } from "@/lib/reportes";

import type { Persona } from "./bloquear";

export type DatosDeReportar = {
  tipo: TipoReporte;
  /** El id de la publicación, la persona, la conversación o la reseña. */
  objeto: string;
  /** Quién responde por eso. */
  persona: Persona;
  cerrar: () => void;
  alBloquear?: () => void;
};

const Formulario = alAbrir(() =>
  import("./formulario-reporte").then(({ FormularioReporte }) => FormularioReporte),
);

/** La misma ventana para reportar cualquier cosa. */
export function Reportar({ abierto, ...datos }: DatosDeReportar & { abierto: boolean }) {
  return (
    <Dialog open={abierto} onOpenChange={(abre) => !abre && datos.cerrar()}>
      <DialogContent>
        <Formulario {...datos} />
      </DialogContent>
    </Dialog>
  );
}
