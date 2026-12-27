"use client";

import { useState } from "react";

import { completarAtributos, opcionesPara, porPreguntar, revisarAtributos } from "@/lib/atributos";
import type { Valores } from "@/lib/borrador";
import { sugerirCategoria, type Categoria } from "@/lib/categorias";
import { revisarPublicacion, type ErroresPublicacion } from "@/lib/validaciones";

export const VALORES_VACIOS: Valores = {
  titulo: "",
  precio: "",
  categoria: null,
  atributos: {},
  estado: null,
  detalle: "",
  descripcion: "",
};

type Campo = Exclude<keyof Valores, "atributos">;

/** Lo escrito y sus errores. Al publicar y al editar se comporta igual. */
export function useValores(iniciales: Valores, categoriaYaElegida: boolean, categorias: Categoria[]) {
  const [valores, setValores] = useState(iniciales);
  const [errores, setErrores] = useState<ErroresPublicacion>({});
  const [categoriaElegida, setCategoriaElegida] = useState(categoriaYaElegida);

  // Lo que pide la categoría, con lo elegido a mano y lo que ya dice el título.
  const pedidos = categorias.find(({ id }) => id === valores.categoria)?.atributos ?? [];
  const atributos = completarAtributos(pedidos, valores.atributos, valores.titulo);
  const datos = { ...valores, atributos };

  function cambiar<C extends Campo>(campo: C, valor: Valores[C]) {
    const cambios: Partial<Valores> = { [campo]: valor };
    // Mientras no la elija la persona, la categoría sigue al título.
    if (campo === "titulo" && !categoriaElegida) {
      cambios.categoria = sugerirCategoria(valor as string, categorias);
    }
    if (campo === "categoria") {
      setCategoriaElegida(true);
      // Lo contestado para una categoría no sirve para otra.
      if (valor !== valores.categoria) cambios.atributos = {};
    }
    setValores((previos) => ({ ...previos, ...cambios }));
    resolver(Object.keys(cambios));
  }

  const resolver = (campos: string[]) =>
    setErrores((previos) => ({
      ...previos,
      ...Object.fromEntries(campos.map((campo) => [campo, undefined])),
    }));

  /** Los datos que toca preguntar ahora, listos para mostrar. */
  const preguntas = porPreguntar(pedidos, atributos).map((atributo) => ({
    atributo,
    opciones: opcionesPara(atributo, pedidos, atributos),
    valor: atributos[atributo.id] ?? [],
    onCambio: (valor: string[]) => {
      setValores((previos) => ({
        ...previos,
        atributos: { ...previos.atributos, [atributo.id]: valor },
      }));
      resolver([atributo.id]);
    },
    error: errores[atributo.id],
  }));

  /** Muestra cada error junto a su campo, lleva al primero y lo devuelve. */
  function mostrar(nuevos: ErroresPublicacion) {
    setErrores(nuevos);
    const [primero, mensaje] = Object.entries(nuevos)[0] ?? [];
    if (!primero || !mensaje) return "";
    const campo = document.querySelector<HTMLElement>(`[name="${primero}"]`);
    campo?.focus({ preventScroll: true });
    (campo?.closest("fieldset, div") ?? document.getElementById(primero))?.scrollIntoView({
      block: "center",
    });
    return mensaje;
  }

  /** Revisa solo estos campos, en el orden en que aparecen. */
  function revisar(campos: string[]) {
    // Sin fotos siempre hay algún error; aquí solo importan los de estos campos.
    const hallados = revisarPublicacion({ ...datos, fotos: [] }, categorias).errores!;
    return !mostrar(
      Object.fromEntries(campos.filter((c) => hallados[c]).map((c) => [c, hallados[c]])),
    );
  }

  const campo = <C extends Campo>(nombre: C) => ({
    valor: valores[nombre],
    onCambio: (valor: Valores[C]) => cambiar(nombre, valor),
    error: errores[nombre],
  });

  return {
    valores,
    datos,
    categoriaElegida,
    campo,
    preguntas,
    /** Si a la categoría le falta algún dato para poder publicar. */
    faltanDatos: Object.keys(revisarAtributos(pedidos, atributos).errores).length > 0,
    pideDatos: pedidos.length > 0,
    revisar,
    mostrar,
  };
}
