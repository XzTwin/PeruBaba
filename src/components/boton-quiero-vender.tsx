"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { activarVentas } from "@/lib/acciones/perfil";

/** Activa las ventas con un toque. Después lleva a `/vender`. */
export function BotonQuieroVender() {
  const router = useRouter();
  const [activando, empezar] = useTransition();

  function activar() {
    empezar(async () => {
      try {
        const { ok } = await activarVentas();
        if (!ok) throw new Error("no se activó");
        toast.success("Listo, ya puedes vender");
        router.push("/vender");
      } catch {
        toast.error("No pudimos activarlo. Vuelve a intentar.");
      }
    });
  }

  return (
    <Button onClick={activar} disabled={activando}>
      {activando && <Spinner />}
      {activando ? "Activando…" : "Quiero vender"}
    </Button>
  );
}
