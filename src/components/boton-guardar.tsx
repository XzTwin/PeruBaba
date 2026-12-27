"use client";

import { HeartIcon } from "@phosphor-icons/react/dist/ssr";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cambiarFavorito } from "@/lib/acciones/favoritos";
import { rutaEntrar } from "@/lib/rutas";

const PENDIENTE = "guardar-al-volver";

/**
 * Guardar en favoritos. A quien no tiene cuenta se le pide entrar, y al volver lo
 * que quería guardar ya está guardado.
 */
export function BotonGuardar({
  publicacionId,
  ruta,
  conCuenta,
  guardada: inicial,
}: {
  publicacionId: string;
  ruta: string;
  conCuenta: boolean;
  guardada: boolean;
}) {
  const router = useRouter();
  const [guardada, setGuardada] = useState(inicial);

  function cambiar(guardar: boolean) {
    void cambiarFavorito(publicacionId, guardar)
      .catch(() => ({ ok: false }))
      .then(({ ok }) => {
        setGuardada(ok ? guardar : !guardar);
        if (!ok) toast.error("No se pudo. Revisa tu internet y vuelve a intentar.");
        else if (!guardar) toast.success("Lo quitamos de tus favoritos");
        else {
          toast.success("Guardado en tus favoritos", {
            action: { label: "Ver", onClick: () => router.push("/favoritos") },
          });
        }
      });
  }

  function alTocar() {
    if (conCuenta) {
      // Se ve el cambio al instante, sin esperar a internet.
      setGuardada(!guardada);
      return cambiar(!guardada);
    }
    try {
      sessionStorage.setItem(PENDIENTE, publicacionId);
    } catch {
      // Sin almacenamiento vuelve igual a esta página, solo que tendrá que tocar otra vez.
    }
    router.push(rutaEntrar({ volver: ruta, motivo: "guardar" }));
  }

  const alVolver = useEffectEvent(() => {
    if (!conCuenta || sessionStorage.getItem(PENDIENTE) !== publicacionId) return;
    sessionStorage.removeItem(PENDIENTE);
    cambiar(true);
  });
  useEffect(() => alVolver(), []);

  return (
    <Button
      variant="outline"
      aria-pressed={guardada}
      aria-label={guardada ? "Quitar de favoritos" : "Guardar en favoritos"}
      onClick={alTocar}
      className="w-13 px-0 text-marca-texto"
    >
      <HeartIcon aria-hidden weight={guardada ? "fill" : "bold"} />
    </Button>
  );
}
