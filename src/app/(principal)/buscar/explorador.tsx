"use client";

import { FadersHorizontalIcon, XIcon } from "@phosphor-icons/react/dist/ssr";
import { useRouter } from "next/navigation";
import { useTransition, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/native-select";
import { ORDENES, POR_PAGINA, rutaBuscar, type Filtros, type Orden } from "@/lib/busqueda";
import type { Categoria } from "@/lib/categorias";
import type { Distrito } from "@/lib/datos/distritos";
import { buscarEstado } from "@/lib/estados";
import { formatearPrecio } from "@/lib/formato";
import { useCapa } from "@/lib/use-capa";
import { cn } from "@/lib/utils";

import { FormularioFiltros } from "./formulario-filtros";

type Props = {
  titulo: string;
  filtros: Filtros;
  categorias: Categoria[];
  distritos: Distrito[];
  /** Los resultados, que llegan del servidor. */
  children: ReactNode;
};

/** Filtros a un lado en computadora; en el celular, en un panel que sube. */
export function Explorador({ titulo, filtros, categorias, distritos, children }: Props) {
  const router = useRouter();
  const [cargando, empezar] = useTransition();
  const panel = useCapa("filtros");

  function ir(cambios: Partial<Filtros>, desdePanel = false) {
    const ruta = rutaBuscar({ ...filtros, ...cambios, hasta: POR_PAGINA });
    empezar(() => {
      // El panel ya ocupa un paso del historial: los resultados toman su lugar.
      if (desdePanel) router.replace(ruta);
      else router.push(ruta, { scroll: false });
    });
  }

  const activos = describirActivos(filtros, categorias, distritos);
  const comunes = { filtros, categorias, distritos };

  return (
    <div className="mt-6 lg:mt-10 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-x-12">
      <aside aria-label="Filtros" className="hidden lg:block">
        <FormularioFiltros {...comunes} alAplicar={ir} alInstante />
      </aside>

      <div>
        <h1 className="text-2xl leading-tight font-extrabold wrap-anywhere md:text-3xl">{titulo}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2.5 lg:justify-end lg:-mt-11">
          <Button
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={() => panel.abrir()}
          >
            <FadersHorizontalIcon aria-hidden weight="bold" />
            Filtros
            {activos.length > 0 && (
              <span className="-mr-1.5 flex size-6 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">
                {activos.length}
              </span>
            )}
          </Button>
          <SelectorOrden filtros={filtros} alElegir={(orden) => ir({ orden })} />
        </div>

        {activos.length > 0 && (
          <ul aria-label="Filtros puestos" className="mt-3 flex flex-wrap gap-x-2">
            {activos.map(({ nombre, quitar }) => (
              <li key={nombre}>
                <button
                  type="button"
                  aria-label={`Quitar filtro: ${nombre}`}
                  onClick={() => ir(quitar)}
                  className="group flex min-h-11 items-center"
                >
                  <span className="flex items-center gap-1.5 rounded-full bg-accent py-1.5 pr-2.5 pl-3.5 text-left text-sm font-semibold text-accent-foreground group-hover:bg-border">
                    {nombre}
                    <XIcon aria-hidden weight="bold" className="size-3.5 shrink-0" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div
          aria-busy={cargando}
          className={cn("mt-4 transition-opacity duration-200", cargando && "opacity-45")}
        >
          {children}
        </div>
      </div>

      <Dialog open={panel.valor !== null} onOpenChange={(abierto) => !abierto && panel.cerrar()}>
        <DialogContent className="pb-0">
          <div className="mb-1 flex items-center justify-between">
            <DialogTitle>Filtros</DialogTitle>
            <DialogClose
              aria-label="Cerrar"
              className="-mr-2.5 flex size-11 items-center justify-center rounded-full hover:bg-secondary"
            >
              <XIcon aria-hidden weight="bold" className="size-5.5" />
            </DialogClose>
          </div>
          <FormularioFiltros
            {...comunes}
            alAplicar={(cambios) => ir(cambios, true)}
            cargando={cargando}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SelectorOrden({
  filtros: { texto, cercanos, orden },
  alElegir,
}: {
  filtros: Filtros;
  alElegir: (orden: Orden | undefined) => void;
}) {
  // Sin elegir nada, cada búsqueda tiene su orden natural.
  const natural = texto ? "Más parecidos" : cercanos ? "Más cerca" : ORDENES.recientes;
  return (
    <div className="min-w-40 flex-1 sm:max-w-64">
      <NativeSelect
        aria-label="Ordenar"
        value={orden ?? ""}
        onChange={(evento) => alElegir((evento.target.value as Orden) || undefined)}
        className="h-11 rounded-full py-0 text-base font-semibold"
      >
        <option value="">{natural}</option>
        {Object.entries(ORDENES)
          .filter(([, nombre]) => nombre !== natural)
          .map(([id, nombre]) => (
            <option key={id} value={id}>
              {nombre}
            </option>
          ))}
      </NativeSelect>
    </div>
  );
}

type Activo = { nombre: string; quitar: Partial<Filtros> };

/** Cada filtro puesto, con su nombre y lo que hay que cambiar para quitarlo. */
function describirActivos(
  { categoria, estados, distrito, cercanos, min, max }: Filtros,
  categorias: Categoria[],
  distritos: Distrito[],
): Activo[] {
  const nombreCategoria = categorias.find(({ id }) => id === categoria)?.nombre;
  const nombreDistrito = distritos.find(({ id }) => id === distrito)?.nombre;
  const [desde, hasta] = [min, max].map((soles) => soles && formatearPrecio(soles * 100));
  const precio =
    desde && hasta ? `${desde} a ${hasta}` : desde ? `Desde ${desde}` : hasta && `Hasta ${hasta}`;

  const todos: (Omit<Activo, "nombre"> & { nombre?: string | 0 })[] = [
    { nombre: nombreCategoria, quitar: { categoria: undefined } },
    { nombre: precio, quitar: { min: undefined, max: undefined } },
    ...estados.map((estado) => ({
      nombre: buscarEstado(estado).nombre,
      quitar: { estados: estados.filter((uno) => uno !== estado) },
    })),
    {
      nombre: nombreDistrito && `${cercanos ? "Cerca de " : ""}${nombreDistrito}`,
      quitar: { distrito: undefined, cercanos: false },
    },
  ];
  return todos.flatMap(({ nombre, quitar }) => (nombre ? [{ nombre, quitar }] : []));
}
