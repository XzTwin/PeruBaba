"use client";

import { useState } from "react";

import type { Valores } from "@/lib/borrador";
import { sugerirCategoria, type Categoria } from "@/lib/categorias";
import { erroresPorCampo, esquemaPublicacion, type ErroresPublicacion } from "@/lib/validaciones";

export const VALORES_VACIOS: Valores = {
  titulo: "",
  precio: "",
  categoria: null,
  estado: null,
  detalle: "",
  descripcion: "",
};

type Campo = keyof Valores;

/** Lo escrito y sus errores. Al publicar y al editar se comporta igual. */
export function useValores(iniciales: Valores, categoriaYaElegida: boolean, categorias: Categoria[]) {
  const [valores, setValores] = useState(iniciales);
  const [errores, setErrores] = useState<ErroresPublicacion>({});
  const [categoriaElegida, setCategoriaElegida] = useState(categoriaYaElegida);

  function cambiar<C extends Campo>(campo: C, valor: Valores[C]) {
    const cambios: Partial<Valores> = { [campo]: valor };
    // Mientras no la elija la persona, la categoría sigue al título.
    if (campo === "titulo" && !categoriaElegida) {
      cambios.categoria = sugerirCategoria(valor as string, categorias);
    }
    if (campo === "categoria") setCategoriaElegida(true);
    setValores((previos) => ({ ...previos, ...cambios }));
    const resueltos = Object.fromEntries(Object.keys(cambios).map((clave) => [clave, undefined]));
    setErrores((previos) => ({ ...previos, ...resueltos }));
  }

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
  function revisar(campos: Campo[]) {
    const resultado = esquemaPublicacion.safeParse({ ...valores, fotos: [] });
    const hallados = erroresPorCampo(resultado.error!);
    return !mostrar(
      Object.fromEntries(campos.filter((c) => hallados[c]).map((c) => [c, hallados[c]])),
    );
  }

  const campo = <C extends Campo>(nombre: C) => ({
    valor: valores[nombre],
    onCambio: (valor: Valores[C]) => cambiar(nombre, valor),
    error: errores[nombre],
  });

  return { valores, categoriaElegida, errores, campo, revisar, mostrar };
}
