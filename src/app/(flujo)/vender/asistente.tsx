"use client";

import { CameraPlusIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  startTransition,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";
import { toast } from "sonner";

import { Aviso } from "@/components/aviso";
import { CampoFotos, useAlbum, useElegirFotos } from "@/components/publicar/campo-fotos";
import {
  CampoCategoria,
  CampoDescripcion,
  CampoDetalle,
  CampoEstado,
  CampoPrecio,
  CampoTitulo,
} from "@/components/publicar/campos";
import { useValores, VALORES_VACIOS } from "@/components/publicar/use-valores";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { publicar } from "@/lib/acciones/publicaciones";
import { Album } from "@/lib/album";
import {
  borrarBorrador,
  guardarFotos,
  guardarTextos,
  leerBorrador,
  type Borrador,
  type Textos,
} from "@/lib/borrador";
import type { Categoria } from "@/lib/categorias";
import { MAX_FOTOS } from "@/lib/fotos";
import { avanzar, retroceder } from "@/lib/historial";
import { rutaEntrar } from "@/lib/rutas";

import { AsistenteCargando, MarcoAsistente, PASOS } from "./marco-asistente";

const VACIO: Borrador = { valores: VALORES_VACIOS, categoriaElegida: false, fotos: [] };
const SIN_CONEXION = "No pudimos publicar. Revisa tu internet y toca «Publicar» otra vez.";

type Props = { usuarioId: string; distrito: string; categorias: Categoria[] };

/** Publicar en tres pasos. Empieza por recuperar lo que quedó a medias, si hay algo. */
export function Asistente(props: Props) {
  const [inicio, setInicio] = useState<{ vez: number; borrador: Borrador } | null>(null);

  useEffect(() => {
    let vigente = true;
    void leerBorrador(props.usuarioId).then(({ textos, fotos }) => {
      const borrador = { ...VACIO, ...textos, fotos };
      if (vigente) setInicio((previo) => previo ?? { vez: 0, borrador });
    });
    return () => {
      vigente = false;
    };
  }, [props.usuarioId]);

  if (!inicio) return <AsistenteCargando />;
  return (
    <Pasos
      // Al publicar o empezar de nuevo, no queda nada de lo anterior.
      key={inicio.vez}
      {...props}
      inicial={inicio.borrador}
      reiniciar={() => {
        void borrarBorrador();
        setInicio({ vez: inicio.vez + 1, borrador: VACIO });
      }}
    />
  );
}

function Pasos({
  usuarioId,
  distrito,
  categorias,
  inicial,
  reiniciar,
}: Props & { inicial: Borrador; reiniciar: () => void }) {
  const router = useRouter();
  const [album] = useState(() => {
    const nuevo = new Album(usuarioId);
    if (inicial.fotos.length) nuevo.restaurar(inicial.fotos);
    return nuevo;
  });
  const fotos = useAlbum(album);
  const { elegir, entradas } = useElegirFotos(album);
  const { valores, categoriaElegida, campo, revisar, mostrar } = useValores(
    inicial.valores,
    inicial.categoriaElegida,
    categorias,
  );
  const hayAlgo = fotos.length > 0 || Object.values(valores).some(Boolean);
  const [recuperado] = useState(hayAlgo);
  const [faltanFotos, setFaltanFotos] = useState(false);
  const [fallo, setFallo] = useState<{ mensaje: string; sinSesion?: boolean }>();
  const [publicando, setPublicando] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);

  // Cada paso es una dirección: el botón atrás del celular vuelve al paso anterior.
  const pedido = Number(useSearchParams().get("paso")) || 1;
  const listoHasta = fotos.length === 0 ? 1 : valores.titulo && valores.precio ? 3 : 2;
  const paso = Math.min(Math.max(pedido, 1), listoHasta);

  // Guarda solo, para poder seguir otro día o después de quedarse sin internet.
  const terminado = useRef(false);
  const textos = useMemo<Textos>(() => ({ valores, categoriaElegida }), [valores, categoriaElegida]);
  useGuardarSolo(textos, terminado, () => guardarTextos(usuarioId, textos));
  useGuardarSolo(fotos, terminado, () => guardarFotos(usuarioId, album.paraGuardar()));

  const pasoAnterior = useRef(paso);
  useEffect(() => {
    if (pasoAnterior.current === paso) return;
    pasoAnterior.current = paso;
    window.scrollTo(0, 0);
    titulo.current?.focus({ preventScroll: true });
  }, [paso]);

  function atras() {
    if (paso === 1) return salir();
    retroceder(paso === 2 ? "/vender" : `?paso=${paso - 1}`);
  }

  function salir() {
    if (hayAlgo) toast.success("Guardamos tu avance para que sigas después");
    router.push("/");
  }

  function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (publicando) return;
    if (paso === 1) {
      setFaltanFotos(fotos.length === 0);
      if (fotos.length) avanzar("?paso=2");
    } else if (paso === 2) {
      if (revisar(["titulo", "precio", "categoria"])) avanzar("?paso=3");
    } else if (revisar(["estado", "detalle", "descripcion"])) {
      void alPublicar();
    }
  }

  async function alPublicar() {
    setFallo(undefined);
    setPublicando(true);
    try {
      const nombres = await album.terminar();
      if (!nombres) throw new Error("fotos sin subir");
      const resultado = await publicar({ ...valores, fotos: nombres } as Parameters<typeof publicar>[0]);
      if (resultado.ok) {
        toast.success("¡Listo! Ya está a la venta");
        // Juntos: así no se ve el primer paso vacío mientras abre la publicación.
        terminado.current = true;
        return startTransition(() => {
          reiniciar();
          router.replace(resultado.ruta);
        });
      }
      // También arriba del botón, por si lo que falta está en otro paso.
      if ("errores" in resultado) setFallo({ mensaje: mostrar(resultado.errores) });
      else setFallo(resultado);
    } catch {
      setFallo({ mensaje: SIN_CONEXION });
    }
    setPublicando(false);
  }

  return (
    <MarcoAsistente
      paso={paso}
      atras={atras}
      salir={salir}
      alEnviar={alEnviar}
      boton={
        <Button type="submit" className="w-full" disabled={publicando}>
          {publicando && <Spinner />}
          {paso < PASOS.length ? "Siguiente" : publicando ? "Publicando…" : "Publicar"}
        </Button>
      }
    >
      <h1 ref={titulo} tabIndex={-1} className="text-3xl font-extrabold outline-none">
        {["Empieza por las fotos", "Cuenta qué es", "Último paso"][paso - 1]}
      </h1>

      {recuperado && paso === 1 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 rounded-lg bg-secondary px-4 py-2">
          <p className="py-1.5">Seguimos donde te quedaste.</p>
          <button
            type="button"
            className="min-h-11 font-bold text-marca-texto underline underline-offset-4"
            onClick={() => {
              terminado.current = true;
              album.descartar();
              reiniciar();
            }}
          >
            Empezar de nuevo
          </button>
        </div>
      )}

      <div className="mt-6 space-y-8">
        {paso === 1 && (
          <CampoFotos
            album={album}
            elegir={elegir}
            error={faltanFotos && !fotos.length ? "Agrega al menos una foto." : undefined}
          />
        )}

        {paso === 2 && (
          <>
            <CampoTitulo {...campo("titulo")} />
            <CampoPrecio {...campo("precio")} />
            <CampoCategoria
              {...campo("categoria")}
              categorias={categorias}
              sugerida={!categoriaElegida && valores.categoria !== null}
            />
          </>
        )}

        {paso === 3 && (
          <>
            <CampoEstado {...campo("estado")} />
            {valores.estado === "con-detalles" && (
              <CampoDetalle {...campo("detalle")}>
                {fotos.length < MAX_FOTOS && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => elegir("galeria")}
                  >
                    <CameraPlusIcon aria-hidden weight="bold" />
                    Agregar una foto
                  </Button>
                )}
                <p role="status" className="mt-2 text-sm text-muted-foreground">
                  {fotos.length === 1 ? "Tienes 1 foto." : `Tienes ${fotos.length} fotos.`}
                </p>
              </CampoDetalle>
            )}
            <CampoDescripcion {...campo("descripcion")} />
            <p className="text-muted-foreground">
              Saldrá en <strong className="text-foreground">{distrito}</strong>, el distrito de tu
              perfil.{" "}
              <Link
                href={`/perfil/editar?${new URLSearchParams({ volver: "/vender?paso=3" })}`}
                className="font-bold text-marca-texto underline underline-offset-4"
              >
                Cambiar
              </Link>
            </p>
            {fallo && (
              <Aviso tipo="error">
                <p>{fallo.mensaje}</p>
                {fallo.sinSesion && (
                  <a
                    href={rutaEntrar({ volver: "/vender?paso=3", motivo: "vender" })}
                    className="mt-1 inline-flex min-h-11 items-center font-bold underline underline-offset-4"
                  >
                    Entrar
                  </a>
                )}
              </Aviso>
            )}
          </>
        )}
      </div>
      {entradas}
    </MarcoAsistente>
  );
}

/**
 * Guarda cuando la persona hace una pausa y, sin esperar, cuando sale de la app o de
 * esta pantalla. `terminado` evita revivir un borrador que ya se publicó o descartó.
 */
function useGuardarSolo<T>(datos: T, terminado: RefObject<boolean>, guardar: () => unknown) {
  const guardado = useRef(datos);
  const ahora = useEffectEvent(() => {
    if (terminado.current || guardado.current === datos) return;
    guardado.current = datos;
    guardar();
  });

  useEffect(() => {
    const espera = setTimeout(() => ahora(), 400);
    return () => clearTimeout(espera);
  }, [datos]);

  useEffect(() => {
    const alOcultar = () => document.visibilityState === "hidden" && ahora();
    document.addEventListener("visibilitychange", alOcultar);
    return () => {
      document.removeEventListener("visibilitychange", alOcultar);
      ahora();
    };
  }, []);
}
