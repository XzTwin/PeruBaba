import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { leerCategorias, type Categoria } from "@/lib/categorias";
import { crearClientePublico } from "@/lib/supabase/servidor";

export async function obtenerCategorias(): Promise<Categoria[]> {
  "use cache";
  cacheTag("categorias");
  cacheLife("hours");

  return leerCategorias(crearClientePublico());
}

/** Los íconos de las opciones que tienen uno, como las prendas. Van aparte: pesan. */
export async function obtenerIconos(categoriaId: string): Promise<Record<string, string>> {
  "use cache";
  cacheTag("categorias");
  cacheLife("hours");

  const { data } = await crearClientePublico()
    .from("opciones")
    .select("id, icono")
    .eq("categoria_id", categoriaId)
    .not("icono", "is", null)
    .throwOnError();
  return Object.fromEntries(data.map(({ id, icono }) => [id, icono!]));
}
