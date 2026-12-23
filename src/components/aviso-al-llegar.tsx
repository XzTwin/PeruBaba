"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { recogerAviso } from "@/lib/aviso-al-llegar";

export function AvisoAlLlegar() {
  useEffect(() => {
    const mensaje = recogerAviso();
    if (mensaje) toast.success(mensaje);
  }, []);
  return null;
}
