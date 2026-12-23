import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { crearClientePublico } from "@/lib/supabase/servidor";

export type Distrito = { id: string; nombre: string; provincia: string };

/** Los 50 distritos de Lima y Callao, en orden alfabético. */
export async function obtenerDistritos(): Promise<Distrito[]> {
  "use cache";
  cacheTag("distritos");
  cacheLife("days");

  const { data } = await crearClientePublico()
    .from("distritos")
    .select("id, nombre, provincia")
    .throwOnError();
  return data.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}
