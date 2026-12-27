import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { Categoria } from "@/lib/categorias";
import { crearClientePublico } from "@/lib/supabase/servidor";

export async function obtenerCategorias(): Promise<Categoria[]> {
  "use cache";
  cacheTag("categorias");
  cacheLife("hours");

  const { data } = await crearClientePublico()
    .from("categorias")
    .select("id, nombre, icono, palabras, palabras_decisivas")
    .order("orden")
    .throwOnError();
  return data;
}
