"use server";

import { updateTag } from "next/cache";

import { obtenerCategorias } from "@/lib/datos/categorias";
import { etiquetaPerfil } from "@/lib/datos/perfiles";
import {
  ETIQUETA_PUBLICACIONES,
  etiquetaPublicacion,
  obtenerMiPublicacion,
} from "@/lib/datos/publicaciones";
import { BUCKET_FOTOS, rutasDeFoto } from "@/lib/fotos";
import { rutaPublicacion } from "@/lib/rutas";
import { obtenerMiPerfil, obtenerSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import {
  revisarPublicacion,
  type DatosPublicacion,
  type ErroresPublicacion,
} from "@/lib/validaciones";

import { explicar, FALLA_NUESTRA, type Fallo } from "./motivos";

export type ResultadoPublicacion =
  | { ok: true; ruta: string }
  | { ok: false; errores: ErroresPublicacion }
  | { ok: false; mensaje: string; sinSesion?: boolean };

const SIN_SESION = {
  ok: false as const,
  sinSesion: true,
  mensaje: "Tu sesión se cerró. Entra otra vez: lo que escribiste sigue aquí.",
};
const YA_NO_EXISTE: Fallo = { ok: false, mensaje: "Esta publicación ya no existe." };
/** La retiró un administrador, o su cuenta está suspendida. Las dos cosas se explican en su sitio. */
const NO_SE_PUEDE: Fallo = {
  ok: false,
  mensaje: "Esta publicación no se puede cambiar. Ábrela para ver por qué.",
};

type Revisada = NonNullable<ReturnType<typeof revisarPublicacion>["datos"]>;

const comoFila = ({ precio, categoria, detalle, descripcion, ...datos }: Revisada) => ({
  ...datos,
  precio_centimos: precio,
  categoria_id: categoria,
  detalle: datos.estado === "con-detalles" ? detalle : null,
  descripcion: descripcion || null,
});

function renovar(codigo: string) {
  updateTag(ETIQUETA_PUBLICACIONES);
  updateTag(etiquetaPublicacion(codigo));
}

async function borrarFotos(vendedorId: string, nombres: string[]) {
  if (nombres.length === 0) return;
  const supabase = await crearClienteServidor();
  const { error } = await supabase.storage
    .from(BUCKET_FOTOS)
    .remove(nombres.flatMap((nombre) => Object.values(rutasDeFoto(vendedorId, nombre))));
  // La publicación ya cambió: una foto suelta no es motivo para mostrar un error.
  if (error) console.error("borrar fotos", error);
}

export async function publicar(datos: DatosPublicacion): Promise<ResultadoPublicacion> {
  const perfil = await obtenerMiPerfil();
  if (!perfil) return SIN_SESION;
  if (perfil.suspendido_en) return explicar("publicar", { message: "cuenta_suspendida" });
  const { datos: revisada, errores } = revisarPublicacion(datos, await obtenerCategorias());
  if (!revisada) return { ok: false, errores };

  const supabase = await crearClienteServidor();
  let { data, error } = await supabase
    .from("publicaciones")
    .insert(comoFila(revisada))
    .select("codigo, titulo")
    .single();
  // Se publicó, pero internet se cortó antes de avisar y la persona tocó otra vez.
  if (error?.code === "23505") {
    ({ data, error } = await supabase
      .from("publicaciones")
      .select("codigo, titulo")
      .eq("vendedor_id", perfil.id)
      .contains("fotos", [revisada.fotos[0]])
      .single());
  }
  if (error) return explicar("publicar", error);
  if (!data) return FALLA_NUESTRA;

  renovar(data.codigo);
  // La primera vez, su perfil pasa a decir que vende.
  if (!perfil.vende_desde) updateTag(etiquetaPerfil(perfil.codigo));
  return { ok: true, ruta: rutaPublicacion(data) };
}

export async function editarPublicacion(
  codigo: string,
  datos: DatosPublicacion,
): Promise<ResultadoPublicacion> {
  if (!(await obtenerSesion())) return SIN_SESION;
  const anterior = await obtenerMiPublicacion(codigo);
  if (!anterior) return YA_NO_EXISTE;
  const { datos: revisada, errores } = revisarPublicacion(datos, await obtenerCategorias());
  if (!revisada) return { ok: false, errores };

  const supabase = await crearClienteServidor();
  const { data: cambiada, error } = await supabase
    .from("publicaciones")
    .update(comoFila(revisada))
    .eq("id", anterior.id)
    .select("id");
  if (error) return explicar("editar publicación", error);
  if (cambiada.length === 0) return NO_SE_PUEDE;

  const quitadas = anterior.fotos.filter(({ nombre }) => !revisada.fotos.includes(nombre));
  await borrarFotos(anterior.vendedor.id, quitadas.map(({ nombre }) => nombre));
  renovar(codigo);
  return { ok: true, ruta: rutaPublicacion({ codigo, titulo: revisada.titulo }) };
}

/** Ponerla en pausa o devolverla a la venta. Para venderla está `marcarVendida`. */
export async function cambiarSituacion(
  codigo: string,
  situacion: "activa" | "pausada",
): Promise<{ ok: true } | Fallo> {
  const anterior = await obtenerMiPublicacion(codigo);
  if (!anterior) return YA_NO_EXISTE;
  if (situacion !== "activa" && situacion !== "pausada") return FALLA_NUESTRA;

  const supabase = await crearClienteServidor();
  const { data: cambiada, error } = await supabase
    .from("publicaciones")
    .update({ situacion })
    .eq("id", anterior.id)
    .select("id");
  if (error) return explicar("cambiar situación", error);
  if (cambiada.length === 0) return NO_SE_PUEDE;
  renovar(codigo);
  return { ok: true };
}

export async function eliminarPublicacion(codigo: string): Promise<{ ok: true } | Fallo> {
  const anterior = await obtenerMiPublicacion(codigo);
  if (!anterior) return YA_NO_EXISTE;

  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("publicaciones").delete().eq("id", anterior.id);
  if (error) return explicar("eliminar publicación", error);
  await borrarFotos(anterior.vendedor.id, anterior.fotos.map(({ nombre }) => nombre));
  renovar(codigo);
  return { ok: true };
}
