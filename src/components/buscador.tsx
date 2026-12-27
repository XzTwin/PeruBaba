"use client";

import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/ssr";
import Form from "next/form";

import { Input } from "@/components/ui/input";

/** Es un formulario común: busca aunque la página no haya terminado de cargar. */
export function Buscador({
  texto,
  etiqueta = "¿Qué estás buscando?",
  ejemplo = etiqueta,
  conservar = {},
}: {
  texto?: string;
  etiqueta?: string;
  /** Lo que se lee dentro del recuadro vacío. */
  ejemplo?: string;
  /** Lo que no se pierde al buscar otra cosa. */
  conservar?: Record<string, string | undefined>;
}) {
  return (
    <Form
      action="/buscar"
      role="search"
      className="relative"
      // Guarda el teclado del celular, que taparía los resultados.
      onSubmit={() => (document.activeElement as HTMLElement | null)?.blur()}
    >
      <Input
        type="search"
        name="q"
        aria-label={etiqueta}
        placeholder={ejemplo}
        defaultValue={texto}
        maxLength={100}
        enterKeyHint="search"
        autoComplete="off"
        className="h-14 rounded-full pr-16 pl-5.5"
      />
      {Object.entries(conservar).map(
        ([clave, valor]) => valor && <input key={clave} type="hidden" name={clave} value={valor} />,
      )}
      <button
        type="submit"
        aria-label="Buscar"
        className="absolute top-1.5 right-1.5 flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-marca-fuerte"
      >
        <MagnifyingGlassIcon aria-hidden weight="bold" className="size-5.5" />
      </button>
    </Form>
  );
}
