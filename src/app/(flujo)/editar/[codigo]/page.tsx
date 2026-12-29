import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BotonAtras } from "@/components/boton-atras";
import { Skeleton } from "@/components/ui/skeleton";
import { paraEditar } from "@/lib/atributos";
import { obtenerCategorias } from "@/lib/datos/categorias";
import { obtenerMiPublicacion } from "@/lib/datos/publicaciones";
import { rutaEditar } from "@/lib/rutas";
import { exigirPerfil } from "@/lib/sesion";

import { FormularioEdicion } from "./formulario-edicion";

export const metadata: Metadata = { title: "Editar publicación" };

type Props = PageProps<"/editar/[codigo]">;

export default function Editar({ params }: Props) {
  return (
    <>
      <div className="flex h-15 items-center gap-1">
        <BotonAtras href="/perfil" />
        <h1 className="text-2xl font-extrabold">Editar publicación</h1>
      </div>
      <Suspense fallback={<Cargando />}>
        <Contenido params={params} />
      </Suspense>
    </>
  );
}

async function Contenido({ params }: Pick<Props, "params">) {
  const { codigo } = await params;
  const perfil = await exigirPerfil(rutaEditar(codigo), "vender");
  const publicacion = await obtenerMiPublicacion(codigo);
  if (!publicacion || publicacion.situacion === "retirada") notFound();

  const { titulo, centimos, estado, detalle, descripcion, categoria, atributos, fotos } = publicacion;
  const categorias = await obtenerCategorias();
  const pedidos = categorias.find(({ id }) => id === categoria.id)?.atributos ?? [];
  return (
    <FormularioEdicion
      // Al volver a entrar después de guardar, empieza con los datos nuevos.
      key={JSON.stringify(publicacion)}
      codigo={codigo}
      usuarioId={perfil.id}
      categorias={categorias}
      fotos={fotos.map(({ nombre, mini }) => ({ id: nombre, nombre, vista: mini, estado: "lista" }))}
      valores={{
        titulo,
        precio: (centimos / 100).toFixed(centimos % 100 === 0 ? 0 : 2),
        categoria: categoria.id,
        atributos: paraEditar(pedidos, atributos),
        estado,
        detalle: detalle ?? "",
        descripcion: descripcion ?? "",
      }}
    />
  );
}

function Cargando() {
  return (
    <div role="status" aria-label="Cargando" className="space-y-7 pt-5">
      <Skeleton className="h-28" />
      <Skeleton className="h-24" />
      <Skeleton className="h-24" />
      <Skeleton className="h-72" />
    </div>
  );
}
