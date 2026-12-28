"use client";

import { useSyncExternalStore } from "react";

/** Uno que la persona ya envió y todavía no llega a la base. */
export type PorEnviar = { id: string; texto: string; fallo?: string };

/**
 * Queda guardado en el celular hasta que sale. Sin señal, el navegador puede cerrar la
 * pestaña para ahorrar memoria: al volver, el mensaje sigue ahí y se puede reintentar.
 */
const listas = new Map<string, PorEnviar[]>();
const oyentes = new Set<() => void>();
const NINGUNO: PorEnviar[] = [];

const claveDe = (codigo: string) => `por-enviar:${codigo}`;

function recuperar(codigo: string): PorEnviar[] {
  try {
    const guardados: PorEnviar[] = JSON.parse(sessionStorage.getItem(claveDe(codigo)) ?? "[]");
    // Los que estaban en camino no salen solos: horas después, quizá ya no quiere decir eso.
    return guardados.map((mensaje) => ({ ...mensaje, fallo: mensaje.fallo ?? "" }));
  } catch {
    return NINGUNO;
  }
}

function leer(codigo: string) {
  let lista = listas.get(codigo);
  if (!lista) listas.set(codigo, (lista = recuperar(codigo)));
  return lista;
}

export function cambiarPorEnviar(codigo: string, cambio: (lista: PorEnviar[]) => PorEnviar[]) {
  const lista = cambio(leer(codigo));
  listas.set(codigo, lista);
  try {
    if (lista.length > 0) sessionStorage.setItem(claveDe(codigo), JSON.stringify(lista));
    else sessionStorage.removeItem(claveDe(codigo));
  } catch {
    // Sin almacenamiento sigue en pantalla mientras no se cierre la página.
  }
  for (const avisar of oyentes) avisar();
}

function suscribir(alCambiar: () => void) {
  oyentes.add(alCambiar);
  return () => void oyentes.delete(alCambiar);
}

export const usePorEnviar = (codigo: string) =>
  useSyncExternalStore(suscribir, () => leer(codigo), () => NINGUNO);
