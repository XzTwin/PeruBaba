"use client";

import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr";
import { useState, type ComponentProps, type ReactNode } from "react";

import { agrupar, type Opcion } from "@/lib/atributos";

import { Pastilla } from "./pastilla";
import { NativeSelect } from "./ui/native-select";

/** Más de estas, sin grupos que las ordenen, se eligen mejor en la lista del celular. */
const MUCHAS = 10;

export const vaEnLista = (opciones: Opcion[]) =>
  opciones.length > MUCHAS && opciones.every(({ grupos }) => !grupos);

type Lista = Pick<
  ComponentProps<"select">,
  "id" | "className" | "aria-label" | "aria-describedby" | "aria-invalid"
>;

/** Las opciones de un dato: pastillas si son pocas o van por grupos; si no, una lista. */
export function OpcionesAtributo({
  nombre,
  opciones,
  elegidas,
  alCambiar,
  varias,
  vacio,
  ...lista
}: {
  nombre: string;
  opciones: Opcion[];
  elegidas: string[];
  alCambiar: (elegidas: string[]) => void;
  varias: boolean;
  /** Lo que dice la lista cuando no hay nada elegido. */
  vacio: string;
} & Lista) {
  if (vaEnLista(opciones)) {
    return (
      <NativeSelect
        name={nombre}
        value={elegidas[0] ?? ""}
        onChange={({ target: { value } }) => alCambiar(value ? [value] : [])}
        {...lista}
      >
        <option value="">{vacio}</option>
        {opciones.map(({ id, nombre: opcion }) => (
          <option key={id} value={id}>
            {opcion}
          </option>
        ))}
      </NativeSelect>
    );
  }

  const pastilla = ({ id, nombre: opcion }: Opcion) => (
    <Pastilla
      key={id}
      tipo={varias ? "checkbox" : "radio"}
      nombre={nombre}
      marcada={elegidas.includes(id)}
      alMarcar={(marcada) => {
        const otras = varias ? elegidas.filter((otra) => otra !== id) : [];
        alCambiar(marcada ? [...otras, id] : otras);
      }}
      className="min-w-13 justify-center"
    >
      {opcion}
    </Pastilla>
  );

  const grupos = agrupar(opciones);
  // Con muchos grupos a la vista habría que deslizar demasiado para llegar al último.
  const plegar = grupos.filter(({ titulo }) => titulo).length > 2;
  return (
    <div className="space-y-4">
      {grupos.map(({ titulo, opciones: suyas }, i) => {
        const pastillas = <div className="flex flex-wrap gap-2">{suyas.map(pastilla)}</div>;
        if (!titulo) return <div key="sueltas">{pastillas}</div>;
        return plegar ? (
          <Plegable
            key={titulo}
            titulo={titulo}
            abierto={i === 0 || suyas.some(({ id }) => elegidas.includes(id))}
          >
            {pastillas}
          </Plegable>
        ) : (
          <div key={titulo}>
            <p className="mb-2 text-sm font-semibold text-muted-foreground">{titulo}</p>
            {pastillas}
          </div>
        );
      })}
    </div>
  );
}

function Plegable({
  titulo,
  abierto,
  children,
}: {
  titulo: string;
  abierto: boolean;
  children: ReactNode;
}) {
  // Solo decide cómo empieza: después lo abre y lo cierra la persona.
  const [alInicio] = useState(abierto);
  return (
    <details open={alInicio} className="group border-b last:border-0">
      <summary className="flex min-h-11 list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
        {titulo}
        <CaretDownIcon
          aria-hidden
          weight="bold"
          className="size-4.5 shrink-0 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="pt-1 pb-4">{children}</div>
    </details>
  );
}
