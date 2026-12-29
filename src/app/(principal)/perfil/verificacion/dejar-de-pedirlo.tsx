"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cancelarVerificacion } from "@/lib/acciones/verificacion";
import { SIN_INTERNET } from "@/lib/sin-internet";

export function DejarDePedirlo() {
  const [ocupado, empezar] = useTransition();
  return (
    <Button
      variant="link"
      size="texto"
      className="mt-3"
      disabled={ocupado}
      onClick={() =>
        empezar(async () => {
          const resultado = await cancelarVerificacion().catch(() => SIN_INTERNET);
          if (resultado.ok) toast.success("Listo. Borramos la foto de tu DNI.");
          else toast.error(resultado.mensaje);
        })
      }
    >
      Ya no quiero. Borren la foto
    </Button>
  );
}
