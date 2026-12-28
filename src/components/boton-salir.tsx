"use client";

import { SignOutIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { avisarAlLlegar } from "@/lib/aviso-al-llegar";
import { quitarAvisosAlSalir } from "@/lib/avisos/este-equipo";
import { borrarBorrador } from "@/lib/borrador";
import { crearClienteNavegador } from "@/lib/supabase/navegador";

export function BotonSalir() {
  const [saliendo, setSaliendo] = useState(false);

  async function salir() {
    setSaliendo(true);
    // Antes de salir: después ya no tendría permiso.
    await quitarAvisosAlSalir().catch(() => {});
    // Solo este dispositivo. Aunque falle la red, aquí la sesión se borra igual.
    await crearClienteNavegador().auth.signOut({ scope: "local" });
    await borrarBorrador();
    // Mensajes que no llegaron a salir, y lo que iba a hacer al volver de entrar.
    sessionStorage.clear();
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
