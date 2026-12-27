"use client";

import { SignOutIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { avisarAlLlegar } from "@/lib/aviso-al-llegar";
import { borrarBorrador } from "@/lib/borrador";
import { crearClienteNavegador } from "@/lib/supabase/navegador";

export function BotonSalir() {
  const [saliendo, setSaliendo] = useState(false);

  async function salir() {
    setSaliendo(true);
    // Solo este dispositivo. Aunque falle la red, aquí la sesión se borra igual.
    await crearClienteNavegador().auth.signOut({ scope: "local" });
    await borrarBorrador();
    avisarAlLlegar("Cerraste tu sesión");
    // Carga de cero: en un celular prestado no debe quedar nada de esta cuenta.
    window.location.replace("/");
  }

  return (
    <Button variant="link" size="texto" className="gap-2" disabled={saliendo} onClick={salir}>
      <SignOutIcon aria-hidden weight="bold" />
      {saliendo ? "Cerrando…" : "Cerrar sesión"}
    </Button>
  );
}
