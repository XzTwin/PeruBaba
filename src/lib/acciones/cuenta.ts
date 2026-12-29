"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";

import { etiquetaPerfil } from "@/lib/datos/perfiles";
import { ETIQUETA_PUBLICACIONES } from "@/lib/datos/publicaciones";
import { obtenerMiPerfil, obtenerSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";

import { explicar, SIN_SESION, type Fallo } from "./motivos";

type Almacen = ReturnType<Awaited<ReturnType<typeof crearClienteServidor>>["storage"]["from"]>;

/** Borra la cuenta de quien lo pide, con todo lo suyo. No se puede deshacer. */
export async function borrarCuenta(): Promise<{ ok: true } | Fallo> {
  const sesion = await obtenerSesion();
  if (!sesion) return SIN_SESION;
  const supabase = await crearClienteServidor();
  const [perfil, resenas] = await Promise.all([
    obtenerMiPerfil(),
    supabase.from("resenas").select("sobre:perfiles!resenas_sobre_id_fkey(codigo)").eq("autor_id", sesion.id),
  ]);

  // Primero los archivos: Supabase no deja borrar a quien todavía es dueño de alguno.
  await Promise.all(
    ["publicaciones", "avatares", "documentos"].map((almacen) =>
      vaciar(supabase.storage.from(almacen), sesion.id),
    ),
  );
  const { error } = await supabase.rpc("borrar_mi_cuenta");
  if (error) return explicar("borrar cuenta", error);

  // Después de responder: si se hace antes, Next.js vuelve a dibujar esta pantalla, que sin perfil
  // manda a completarlo.
  after(() => {
    updateTag(ETIQUETA_PUBLICACIONES);
    if (perfil) updateTag(etiquetaPerfil(perfil.codigo));
    // Las reseñas que escribió se quedan sin su nombre.
    for (const { sobre } of resenas.data ?? []) updateTag(etiquetaPerfil(sobre.codigo));
  });
  return { ok: true };
}

/** Su carpeta, de mil en mil. Si algo se queda, lo recoge la limpieza de cada día. */
async function vaciar(almacen: Almacen, carpeta: string) {
  for (;;) {
    const { data: archivos } = await almacen.list(carpeta, { limit: 1000 });
    if (!archivos?.length) return;
    const { data: borrados } = await almacen.remove(archivos.map(({ name }) => `${carpeta}/${name}`));
    if (!borrados?.length) return;
  }
}
