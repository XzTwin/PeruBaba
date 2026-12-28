"use client";

import { useEffect, useEffectEvent, useId, useRef, useState, type ReactNode } from "react";

import { OpcionesAtributo } from "@/components/opciones-atributo";
import { OpcionesDistrito } from "@/components/opciones-distrito";
import { Pastilla } from "@/components/pastilla";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { opcionesPara, soloValidos } from "@/lib/atributos";
import { rutaBuscar, type Filtros } from "@/lib/busqueda";
import type { Categoria } from "@/lib/categorias";
import type { Distrito } from "@/lib/datos/distritos";
import { ESTADOS } from "@/lib/estados";

const SIN_NADA: Partial<Filtros> = {
  categoria: undefined,
  atributos: {},
  estados: [],
  distrito: undefined,
  cercanos: false,
  min: undefined,
  max: undefined,
};

export function FormularioFiltros({
  filtros,
  categorias,
  distritos,
  alAplicar,
  alInstante = false,
  cargando = false,
  abrirEn,
}: {
  filtros: Filtros;
  categorias: Categoria[];
  distritos: Distrito[];
  alAplicar: (cambios: Partial<Filtros>) => void;
  /** En computadora no hay botón: cada cambio se ve al momento. */
  alInstante?: boolean;
  cargando?: boolean;
  /** El dato que se vino a elegir: se abre a esa altura. */
  abrirEn?: string;
}) {
  const id = useId();
  const [valores, setValores] = useState(filtros);

  // Si cambian por otro lado (atrás, o al quitar uno), aquí también.
  const [previos, setPrevios] = useState(filtros);
  if (rutaBuscar(previos) !== rutaBuscar(filtros)) {
    setPrevios(filtros);
    setValores(filtros);
  }

  function cambiar(cambios: Partial<Filtros>) {
    const nuevos = { ...valores, ...cambios };
    setValores(nuevos);
    if (alInstante) alAplicar(nuevos);
  }

  const pedidos = categorias.find(({ id: suyo }) => suyo === valores.categoria)?.atributos ?? [];

  function campoPrecio(clave: "min" | "max", nombre: string) {
    return (
      <div className="relative">
        <span
          aria-hidden
          className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
        >
          S/
        </span>
        <Input
          aria-label={`Precio ${nombre}`}
          placeholder={nombre}
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          maxLength={6}
          value={valores[clave] ?? ""}
          onChange={(evento) => {
            const soles = Number(evento.target.value.replace(/\D/g, ""));
            setValores({ ...valores, [clave]: soles || undefined });
          }}
          // Mientras se escribe todavía no se sabe el precio completo.
          onBlur={() => alInstante && valores[clave] !== filtros[clave] && alAplicar(valores)}
          className="h-12 pl-10 text-base"
        />
      </div>
    );
  }

  return (
    <form
      onSubmit={(evento) => {
        evento.preventDefault();
        alAplicar(valores);
      }}
      className={alInstante ? undefined : "flex min-h-0 flex-1 flex-col"}
    >
      <div className={alInstante ? "space-y-7" : "-mx-5 space-y-7 overflow-y-auto px-5 pt-3 pb-6"}>
        <Grupo titulo="Categoría">
          <NativeSelect
            aria-label="Categoría"
            value={valores.categoria ?? ""}
            onChange={({ target: { value } }) =>
              cambiar({ categoria: value || undefined, atributos: {} })
            }
            className="h-12 text-base"
          >
            <option value="">Todas</option>
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nombre}
              </option>
            ))}
          </NativeSelect>
        </Grupo>

        {pedidos.map((atributo) => {
          const opciones = opcionesPara(atributo, pedidos, valores.atributos);
          if (opciones.length === 0) return null;
          return (
            <Grupo key={atributo.id} titulo={atributo.nombre} aLaVista={abrirEn === atributo.id}>
              <OpcionesAtributo
                nombre={`${id}-${atributo.id}`}
                aria-label={atributo.nombre}
                opciones={opciones}
                elegidas={valores.atributos[atributo.id] ?? []}
                alCambiar={(elegidas) =>
                  cambiar({
                    atributos: soloValidos(pedidos, {
                      ...valores.atributos,
                      [atributo.id]: elegidas,
                    }),
                  })
                }
                varias
                vacio="Cualquiera"
                className="h-12 text-base"
              />
            </Grupo>
          );
        })}

        <Grupo titulo="Precio">
          <div className="grid grid-cols-2 gap-2.5">
            {campoPrecio("min", "Desde")}
            {campoPrecio("max", "Hasta")}
          </div>
        </Grupo>

        <Grupo titulo="Estado">
          <div className="flex flex-wrap gap-2">
            {ESTADOS.map((estado) => (
              <Pastilla
                key={estado.id}
                tipo="checkbox"
                marcada={valores.estados.includes(estado.id)}
                alMarcar={(marcada) =>
                  cambiar({
                    estados: ESTADOS.map(({ id: uno }) => uno).filter((uno) =>
                      uno === estado.id ? marcada : valores.estados.includes(uno),
                    ),
                  })
                }
              >
                {estado.nombre}
              </Pastilla>
            ))}
          </div>
        </Grupo>

        <Grupo titulo="Distrito">
          <NativeSelect
            aria-label="Distrito"
            value={valores.distrito ?? ""}
            onChange={({ target: { value } }) =>
              cambiar({
                distrito: value || undefined,
                // Al elegir uno por primera vez conviene ver también los de al lado.
                cercanos: value !== "" && (valores.distrito === undefined || valores.cercanos),
              })
            }
            className="h-12 text-base"
          >
            <option value="">Todo Lima y Callao</option>
            <OpcionesDistrito distritos={distritos} />
          </NativeSelect>
          {valores.distrito && (
            <label className="mt-1.5 flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={valores.cercanos}
                onChange={(evento) => cambiar({ cercanos: evento.target.checked })}
                className="size-5.5 shrink-0 accent-primary"
              />
              Incluir distritos cercanos
            </label>
          )}
        </Grupo>
      </div>

      {!alInstante && (
        <div className="-mx-5 flex flex-wrap gap-3 border-t px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <Button
            type="button"
            variant="outline"
            className="px-5"
            onClick={() => setValores({ ...valores, ...SIN_NADA })}
          >
            Limpiar
          </Button>
          <Button type="submit" className="flex-1" disabled={cargando}>
            {cargando && <Spinner />}
            Ver resultados
          </Button>
        </div>
      )}
    </form>
  );
}

function Grupo({
  titulo,
  aLaVista = false,
  children,
}: {
  titulo: string;
  aLaVista?: boolean;
  children: ReactNode;
}) {
  const grupo = useRef<HTMLFieldSetElement>(null);
  const alAbrir = useEffectEvent(() => aLaVista && grupo.current?.scrollIntoView());
  useEffect(() => void alAbrir(), []);

  return (
    <fieldset ref={grupo} className="scroll-mt-3">
      <legend className="mb-2.5 font-heading text-lg font-bold">{titulo}</legend>
      {children}
    </fieldset>
  );
}
