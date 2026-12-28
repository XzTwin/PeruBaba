"use client";

import { useEffect } from "react";

import { ponerAvisosAlDia } from "@/lib/avisos/este-equipo";

/** Si este navegador ya recibe avisos, que sean los de quien lo usa ahora. */
export function AvisosAlDia({ persona, clave }: { persona: string; clave: string }) {
  useEffect(() => {
    // Si falla, lo intenta en la próxima página.
    ponerAvisosAlDia(persona, clave).catch(() => {});
  }, [persona, clave]);
  return null;
}
