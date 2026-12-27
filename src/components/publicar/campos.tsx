"use client";

import type { ReactNode } from "react";

import { Campo, describir, ErrorDeCampo } from "@/components/campo";
import { EtiquetaPrecio } from "@/components/etiqueta-precio";
import { IconoCategoria } from "@/components/icono-categoria";
import { OpcionesAtributo, vaEnLista } from "@/components/opciones-atributo";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { LARGO_LIBRE, type Atributo, type Opcion } from "@/lib/atributos";
import type { Categoria } from "@/lib/categorias";
import { ESTADOS, type Estado } from "@/lib/estados";
import { leerPrecio } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { LARGO_DESCRIPCION, LARGO_DETALLE, LARGO_TITULO } from "@/lib/validaciones";

type Props<T> = { valor: T; onCambio: (valor: T) => void; error?: string };

export function CampoTitulo({ valor, onCambio, error }: Props<string>) {
  return (
    <Campo id="titulo" etiqueta="¿Qué vendes?" ayuda="Por ejemplo: Bicicleta aro 26" error={error}>
      <Input
        id="titulo"
        name="titulo"
        value={valor}
        onChange={(evento) => onCambio(evento.target.value)}
        onKeyDown={(evento) => {
          if (evento.key !== "Enter") return;
          evento.preventDefault();
          document.getElementById("precio")?.focus();
        }}
        maxLength={LARGO_TITULO}
        enterKeyHint="next"
        autoComplete="off"
        {...describir("titulo", { ayuda: true, error })}
      />
    </Campo>
  );
}

export function CampoPrecio({ valor, onCambio, error }: Props<string>) {
  const centimos = leerPrecio(valor);
  return (
    <Campo id="precio" etiqueta="¿Cuánto pides?" error={error}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="relative w-44">
          <span
            aria-hidden
            className="absolute top-1/2 left-4 -translate-y-1/2 font-heading text-xl font-bold text-muted-foreground"
          >
            S/
          </span>
          <Input
            id="precio"
            name="precio"
            value={valor}
            onChange={(evento) => onCambio(evento.target.value)}
            inputMode="decimal"
            enterKeyHint="done"
            autoComplete="off"
            maxLength={14}
            className="pl-12 font-heading text-xl font-bold"
            {...describir("precio", { error })}
          />
        </div>
        {/* Así se verá: confirma que un punto o una coma se entendieron bien. */}
        {centimos !== null && centimos >= 100 && (
          <span aria-hidden className="animate-aparecer">
            <EtiquetaPrecio
              centimos={centimos}
              className="pl-3.5 text-accent-foreground [--etiqueta-fondo:var(--accent)] [--etiqueta:2.5rem]"
            />
          </span>
        )}
      </div>
    </Campo>
  );
}

function GrupoDeOpciones({
  id,
  titulo,
  ayuda,
  error,
  children,
}: {
  id: string;
  titulo: string;
  ayuda?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <fieldset {...describir(id, { ayuda: Boolean(ayuda), error })}>
      <legend className="font-heading text-[1.125rem] font-bold">{titulo}</legend>
      {ayuda && (
        <p id={`${id}-ayuda`} className="mt-1 text-sm text-muted-foreground">
          {ayuda}
        </p>
      )}
      <div className="mt-2.5">{children}</div>
      <ErrorDeCampo id={id} mensaje={error} />
    </fieldset>
  );
}

const estiloOpcion = (elegida: boolean) =>
  cn(
    "relative cursor-pointer rounded-lg border-[1.5px] transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
    elegida ? "border-primary bg-accent" : "border-input hover:border-foreground",
  );

export function CampoCategoria({
  valor,
  onCambio,
  error,
  categorias,
  sugerida,
}: Props<string | null> & { categorias: Categoria[]; sugerida: boolean }) {
  return (
    <GrupoDeOpciones
      id="categoria"
      titulo="Categoría"
      ayuda={
        sugerida ? "La elegimos por lo que escribiste. Puedes cambiarla." : "Elige dónde va mejor."
      }
      error={error}
    >
      <div className="grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] gap-2">
        {categorias.map(({ id, nombre, icono }) => (
          <label
            key={id}
            className={cn(
              estiloOpcion(valor === id),
              "flex min-h-24 flex-col items-center justify-center gap-1.5 px-1.5 py-2.5 text-center text-sm leading-tight",
              valor === id && "font-bold text-accent-foreground",
            )}
          >
            <input
              type="radio"
              name="categoria"
              value={id}
              checked={valor === id}
              onChange={() => onCambio(id)}
              className="sr-only"
            />
            <IconoCategoria trazo={icono} className={cn(valor !== id && "text-marca-texto")} />
            {nombre}
          </label>
        ))}
      </div>
    </GrupoDeOpciones>
  );
}

/** Un dato que pide la categoría. La base dice qué se pregunta y con qué opciones. */
export function CampoAtributo({
  atributo: { id, pregunta, ayuda, varias, libre },
  opciones,
  valor,
  onCambio,
  error,
}: Props<string[]> & { atributo: Atributo; opciones: Opcion[] }) {
  const comunes = { nombre: id, opciones, elegidas: valor, alCambiar: onCambio, varias };

  if (libre || vaEnLista(opciones)) {
    return (
      <Campo id={id} etiqueta={pregunta} ayuda={ayuda} error={error}>
        {libre ? (
          <>
            <Input
              id={id}
              name={id}
              list={`${id}-sugerencias`}
              value={valor[0] ?? ""}
              onChange={(evento) => onCambio([evento.target.value])}
              maxLength={LARGO_LIBRE}
              enterKeyHint="done"
              autoComplete="off"
              {...describir(id, { ayuda: Boolean(ayuda), error })}
            />
            <datalist id={`${id}-sugerencias`}>
              {opciones.map((opcion) => (
                <option key={opcion.id} value={opcion.nombre} />
              ))}
            </datalist>
          </>
        ) : (
          <OpcionesAtributo
            {...comunes}
            id={id}
            vacio="Elige una opción"
            {...describir(id, { ayuda: Boolean(ayuda), error })}
          />
        )}
      </Campo>
    );
  }
  return (
    <GrupoDeOpciones id={id} titulo={pregunta} ayuda={ayuda} error={error}>
      <OpcionesAtributo {...comunes} vacio="" />
    </GrupoDeOpciones>
  );
}

export function CampoEstado({ valor, onCambio, error }: Props<Estado | null>) {
  return (
    <GrupoDeOpciones id="estado" titulo="¿En qué estado está?" error={error}>
      <div className="grid gap-2 sm:grid-cols-2">
        {ESTADOS.map(({ id, nombre, frase }) => (
          <label key={id} className={cn(estiloOpcion(valor === id), "block px-4 py-2.5")}>
            <input
              type="radio"
              name="estado"
              value={id}
              checked={valor === id}
              onChange={() => onCambio(id)}
              className="sr-only"
            />
            <span className={cn("font-heading font-bold", valor === id && "text-accent-foreground")}>
              {nombre}
            </span>
            <span className="block text-sm leading-snug text-muted-foreground">{frase}</span>
          </label>
        ))}
      </div>
    </GrupoDeOpciones>
  );
}

/** Aparece solo si algo tiene detalles: contarlos es parte del trato. */
export function CampoDetalle({
  valor,
  onCambio,
  error,
  children,
}: Props<string> & { children?: ReactNode }) {
  return (
    <div className="animate-aparecer">
      <Campo
        id="detalle"
        etiqueta="¿Qué detalle tiene?"
        ayuda="Dilo tal como es: quien compra lo agradece."
        error={error}
      >
        <Textarea
          id="detalle"
          name="detalle"
          value={valor}
          onChange={(evento) => onCambio(evento.target.value)}
          maxLength={LARGO_DETALLE}
          className="min-h-20"
          {...describir("detalle", { ayuda: true, error })}
        />
      </Campo>
      {children}
    </div>
  );
}

export function CampoDescripcion({ valor, onCambio, error }: Props<string>) {
  const quedan = LARGO_DESCRIPCION - valor.length;
  return (
    <Campo
      id="descripcion"
      etiqueta="Algo más que quieras contar"
      ayuda="Opcional. Medidas, cuánto lo usaste, por qué lo vendes."
      error={error}
    >
      <Textarea
        id="descripcion"
        name="descripcion"
        value={valor}
        onChange={(evento) => onCambio(evento.target.value)}
        maxLength={LARGO_DESCRIPCION}
        {...describir("descripcion", { ayuda: true, error })}
      />
      {quedan < 200 && <p className="mt-1 text-sm text-muted-foreground">Te quedan {quedan} letras.</p>}
    </Campo>
  );
}
