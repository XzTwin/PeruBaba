"use client";

import { useRouter } from "next/navigation";
import { startTransition, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Aviso } from "@/components/aviso";
import { CampoFotos, useAlbum, useElegirFotos } from "@/components/publicar/campo-fotos";
import {
  CampoAtributo,
  CampoCategoria,
  CampoDescripcion,
  CampoDetalle,
  CampoEstado,
  CampoPrecio,
  CampoTitulo,
} from "@/components/publicar/campos";
import { useValores } from "@/components/publicar/use-valores";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { editarPublicacion } from "@/lib/acciones/publicaciones";
import { Album, type FotoElegida } from "@/lib/album";
import type { Valores } from "@/lib/borrador";
import type { Categoria } from "@/lib/categorias";
import { useListo } from "@/lib/use-listo";

/** Lo mismo que al publicar, pero todo en una sola pantalla. */
export function FormularioEdicion({
  codigo,
  usuarioId,
  categorias,
  fotos: iniciales,
  valores: valoresIniciales,
}: {
  codigo: string;
  usuarioId: string;
  categorias: Categoria[];
  fotos: FotoElegida[];
  valores: Valores;
}) {
  const router = useRouter();
  const listo = useListo();
  const [album] = useState(() => new Album(usuarioId, iniciales));
  const fotos = useAlbum(album);
  const { elegir, entradas } = useElegirFotos(album);
  const { valores, datos, campo, preguntas, revisar, mostrar } = useValores(
    valoresIniciales,
    true,
    categorias,
  );
  const [fallo, setFallo] = useState<string>();
  const [guardando, setGuardando] = useState(false);
  const sinFotos = fotos.length === 0 ? "Agrega al menos una foto." : undefined;

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (guardando) return;
    const deLaCategoria = preguntas.map(({ atributo }) => atributo.id);
    const campos = ["titulo", "precio", "categoria", ...deLaCategoria, "estado", "detalle", "descripcion"];
    if (!revisar(campos)) return;
    if (sinFotos) return window.scrollTo({ top: 0, behavior: "smooth" });

    setFallo(undefined);
    setGuardando(true);
    try {
      const nombres = await album.terminar();
      if (!nombres) throw new Error("fotos sin subir");
      const resultado = await editarPublicacion(codigo, {
        ...datos,
        fotos: nombres,
      } as Parameters<typeof editarPublicacion>[1]);
      if (resultado.ok) {
        toast.success("Cambios guardados");
        return startTransition(() => {
          setGuardando(false);
          router.replace(resultado.ruta);
        });
      }
      setFallo("errores" in resultado ? mostrar(resultado.errores) : resultado.mensaje);
    } catch {
      setFallo("No pudimos guardar. Revisa tu internet y vuelve a intentar.");
    }
    setGuardando(false);
  }

  return (
    <form onSubmit={alEnviar} noValidate className="flex flex-1 flex-col">
      <fieldset disabled={!listo} className="flex-1 space-y-8 pt-3 pb-8">
        <legend className="sr-only">Datos de la publicación</legend>
        <CampoFotos album={album} elegir={elegir} error={sinFotos} />
        <CampoTitulo {...campo("titulo")} />
        <CampoPrecio {...campo("precio")} />
        <CampoCategoria {...campo("categoria")} categorias={categorias} sugerida={false} />
        {preguntas.map((pregunta) => (
          <CampoAtributo key={pregunta.atributo.id} {...pregunta} />
        ))}
        <CampoEstado {...campo("estado")} />
        {valores.estado === "con-detalles" && <CampoDetalle {...campo("detalle")} />}
        <CampoDescripcion {...campo("descripcion")} />
        {fallo && <Aviso tipo="error">{fallo}</Aviso>}
      </fieldset>
      {entradas}
      <div className="sticky bottom-0 z-10 -mx-4 border-t bg-background px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:mx-0 md:px-0 md:pb-8">
        <Button type="submit" className="w-full" disabled={!listo || guardando}>
          {guardando && <Spinner />}
          {guardando ? "Guardando…" : "Guardar cambios"}
        </Button>
      </div>
    </form>
  );
}
