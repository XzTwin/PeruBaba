"use client";

import { SignOutIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { salirDeEsteEquipo } from "@/lib/salir";

export function BotonSalir() {
  const [saliendo, setSaliendo] = useState(false);

  function salir() {
    setSaliendo(true);
    void salirDeEsteEquipo("Cerraste tu sesión");
  }

  return (
    <Button variant="link" size="texto" className="gap-2" disabled={saliendo} onClick={salir}>
      <SignOutIcon aria-hidden weight="bold" />
      {saliendo ? "Cerrando…" : "Cerrar sesión"}
    </Button>
  );
}
