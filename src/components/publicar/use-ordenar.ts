"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from "react";

type Lugar = { x: number; y: number; ancho: number; alto: number };
type Arrastre = { id: string; x: number; y: number; lugares: Lugar[] };

const ESPERA_TACTIL = 220;

const lugarDe = (elemento: HTMLElement): Lugar => ({
  x: elemento.offsetLeft,
  y: elemento.offsetTop,
  ancho: elemento.offsetWidth,
  alto: elemento.offsetHeight,
});

const piezasDe = (lista: HTMLElement) => [...lista.querySelectorAll<HTMLElement>("[data-pieza]")];

/**
 * Reordenar una cuadrícula con el dedo o el mouse. En el celular hay que mantener
 * apretado un instante: así un toque sigue siendo un toque, y deslizar sigue
 * moviendo la página. Cada pieza lleva `data-pieza` con su id.
 */
export function useOrdenar(
  lista: RefObject<HTMLElement | null>,
  mover: (id: string, posicion: number) => void,
) {
  const [arrastre, setArrastre] = useState<Arrastre | null>(null);
  const moviendo = useRef(false);

  // El celular solo deja frenar el deslizamiento si esto se registra desde antes.
  useEffect(() => {
    const elemento = lista.current;
    const frenar = (evento: Event) => {
      if (moviendo.current) evento.preventDefault();
    };
    elemento?.addEventListener("touchmove", frenar, { passive: false });
    return () => elemento?.removeEventListener("touchmove", frenar);
  }, [lista]);

  function alPresionar(evento: PointerEvent<HTMLElement>, id: string) {
    moviendo.current = false;
    if (evento.button !== 0 || !evento.isPrimary) return;
    const tactil = evento.pointerType !== "mouse";
    const inicio = { x: evento.clientX, y: evento.clientY };
    const marco = lista.current!;
    let lugares: Lugar[] = [];
    let agarre = { x: 0, y: 0 };

    function empezar() {
      const piezas = piezasDe(marco);
      const { left, top } = marco.getBoundingClientRect();
      lugares = piezas.map(lugarDe);
      const propio = lugares[piezas.findIndex((pieza) => pieza.dataset.pieza === id)];
      agarre = { x: inicio.x - left - propio.x, y: inicio.y - top - propio.y };
      moviendo.current = true;
      navigator.vibrate?.(10);
      seguir(inicio.x, inicio.y);
    }

    function seguir(clienteX: number, clienteY: number) {
      const { left, top } = marco.getBoundingClientRect();
      const x = clienteX - left - agarre.x;
      const y = clienteY - top - agarre.y;
      const distancias = lugares.map((lugar) => Math.hypot(lugar.x - x, lugar.y - y));
      mover(id, distancias.indexOf(Math.min(...distancias)));
      setArrastre({ id, x, y, lugares });
    }

    function alMover({ clientX, clientY }: globalThis.PointerEvent) {
      if (moviendo.current) return seguir(clientX, clientY);
      const distancia = Math.hypot(clientX - inicio.x, clientY - inicio.y);
      if (tactil ? distancia > 10 : distancia < 6) return void (tactil && soltar());
      if (!tactil) empezar();
    }

    function soltar() {
      clearTimeout(espera);
      window.removeEventListener("pointermove", alMover);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
      setArrastre(null);
    }

    const espera = tactil ? setTimeout(empezar, ESPERA_TACTIL) : undefined;
    window.addEventListener("pointermove", alMover);
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
  }

  /** Dónde dibujar la pieza que se está moviendo. */
  function estiloDe(id: string, posicion: number) {
    if (arrastre?.id !== id) return undefined;
    const lugar = arrastre.lugares[posicion];
    return { translate: `${arrastre.x - lugar.x}px ${arrastre.y - lugar.y}px` };
  }

  return {
    alPresionar,
    estiloDe,
    moviendo: arrastre?.id,
    /** Al soltar, el navegador cuenta también un toque. Este dice si hay que ignorarlo. */
    fueArrastre: () => moviendo.current,
  };
}

/** Cuando cambia el orden, cada pieza se desliza a su sitio en vez de saltar. */
export function useAcomodar(lista: RefObject<HTMLElement | null>, orden: string, fija?: string) {
  const anteriores = useRef(new Map<string, Lugar>());

  useLayoutEffect(() => {
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nuevos = new Map<string, Lugar>();
    for (const pieza of piezasDe(lista.current!)) {
      const id = pieza.dataset.pieza!;
      const [antes, ahora] = [anteriores.current.get(id), lugarDe(pieza)];
      nuevos.set(id, ahora);
      if (quieto || id === fija || !antes || (antes.x === ahora.x && antes.y === ahora.y)) continue;
      pieza.animate(
        [{ transform: `translate(${antes.x - ahora.x}px, ${antes.y - ahora.y}px)` }, { transform: "none" }],
        { duration: 180, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
      );
    }
    anteriores.current = nuevos;
    // `fija` no cambia dónde está cada una: solo a cuál no animar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lista, orden]);
}
