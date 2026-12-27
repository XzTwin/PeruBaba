import { enPalabras, primeraEn } from "./palabras";

export type Opcion = {
  id: string;
  nombre: string;
  /** Cómo se dice dentro de una oración: "para mujer", "talla M". */
  frase: string | null;
  /** Si el título las trae, se marca sola. */
  palabras: string[];
  /** Solo se ofrece si lo ya elegido muestra alguno de estos grupos. */
  grupos: string[] | null;
  /** Los grupos que abre al elegirla, en el orden en que conviene verlos. */
  muestra: string[] | null;
};

/** Un dato que pide una categoría: la talla, la marca… Viene de la base, igual que ella. */
export type Atributo = {
  id: string;
  nombre: string;
  pregunta: string;
  ayuda: string | null;
  /** Qué decir si no se responde. Null: es opcional. */
  falta: string | null;
  varias: boolean;
  /** Se escribe, y las opciones son sugerencias. */
  libre: boolean;
  en_tarjeta: boolean;
  opciones: Opcion[];
};

/** Las respuestas: { genero: ["mujer"], talla: ["m"] } */
export type Elegidos = Record<string, string[]>;

export const LARGO_LIBRE = 30;

/**
 * Las opciones que van con lo ya elegido: una zapatilla no tiene talla M. Lo primero que
 * se eligió ordena los grupos: si es para niña, sus tallas van antes que las de adulto. Las
 * que valen para varios grupos, como «Otra», van al final.
 */
export function opcionesPara(atributo: Atributo, atributos: Atributo[], elegidos: Elegidos) {
  const limites = atributos
    .slice(0, atributos.indexOf(atributo))
    .map(({ id, opciones }) =>
      opciones.flatMap(({ id: opcion, muestra }) =>
        muestra && elegidos[id]?.includes(opcion) ? [muestra] : [],
      ),
    )
    .filter((muestras) => muestras.length > 0)
    .map((muestras) => muestras.flat());
  const orden = limites[0] ?? [];
  const lugar = ({ grupos }: Opcion) =>
    grupos?.length === 1 ? orden.indexOf(grupos[0]) : orden.length;
  return atributo.opciones
    .filter(
      ({ grupos }) =>
        !grupos || limites.every((limite) => grupos.some((grupo) => limite.includes(grupo))),
    )
    .sort((a, b) => lugar(a) - lugar(b));
}

/** De lo elegido, lo que existe y va con lo demás, siempre en el mismo orden. */
export function soloValidos(atributos: Atributo[], elegidos: Record<string, unknown[]>) {
  const validos: Elegidos = {};
  for (const atributo of atributos) {
    const suyos = opcionesPara(atributo, atributos, validos)
      .map(({ id }) => id)
      .filter((opcion) => elegidos[atributo.id]?.includes(opcion));
    if (suyos.length) validos[atributo.id] = suyos;
  }
  return validos;
}

/** Para los filtros: solo lo que tiene algo a la venta, y lo que ya está elegido. */
export const soloConVenta = (atributos: Atributo[], enVenta: Elegidos = {}, elegidos: Elegidos = {}) =>
  atributos
    .map((atributo) => ({
      ...atributo,
      opciones: atributo.opciones.filter(({ id }) =>
        [enVenta, elegidos].some((lista) => lista[atributo.id]?.includes(id)),
      ),
    }))
    .filter(({ opciones }) => opciones.length > 0);

/** Las tallas en letras, en números, de calzado… Al final, las que valen para varios. */
export function agrupar(opciones: Opcion[]) {
  const titulos = opciones.map(({ grupos }) => (grupos?.length === 1 ? grupos[0] : null));
  const distintos = [...new Set(titulos)];
  // Con un solo grupo no hay nada que separar.
  if (distintos.filter(Boolean).length < 2) return [{ titulo: null, opciones }];
  return distintos
    .sort((a, b) => Number(a === null) - Number(b === null))
    .map((titulo) => ({ titulo, opciones: opciones.filter((_, i) => titulos[i] === titulo) }));
}

/** Lo que toca preguntar: la talla espera a saber para quién y qué prenda es. */
export function porPreguntar(atributos: Atributo[], elegidos: Elegidos) {
  return atributos.filter((atributo, i) => {
    const depende = atributo.opciones.some(({ grupos }) => grupos);
    const faltaAlgo = atributos
      .slice(0, i)
      .some(({ id, opciones }) => opciones.some(({ muestra }) => muestra) && !elegidos[id]?.length);
    if (depende && faltaAlgo) return false;
    return atributo.libre || opcionesPara(atributo, atributos, elegidos).length > 0;
  });
}

/**
 * Lo elegido a mano y, en lo demás, lo que ya dice el título: "Casaca de niña, talla 8".
 * Lo que no va con el resto se queda fuera.
 */
export function completarAtributos(atributos: Atributo[], aMano: Elegidos, titulo: string) {
  const completos: Elegidos = {};
  for (const atributo of atributos) {
    const { id, libre, varias } = atributo;
    const opciones = opcionesPara(atributo, atributos, completos);
    const elegidas = aMano[id]?.filter((valor) => libre || opciones.some((o) => o.id === valor));
    // Vacío a propósito: no se vuelve a marcar solo.
    if (elegidas?.length || aMano[id]?.length === 0) {
      completos[id] = elegidas!;
      continue;
    }
    const nombradas = varias
      ? opciones.filter(({ palabras }) => primeraEn(titulo, [palabras], (frases) => frases))
      : [primeraEn(titulo, opciones, ({ palabras }) => palabras)?.cosa].filter((o) => o !== undefined);
    if (nombradas.length) completos[id] = nombradas.map((o) => (libre ? o.nombre : o.id));
  }
  return completos;
}

/**
 * Lo que se guarda y qué falta. La base repite estas reglas en
 * interno.revisar_atributos: si cambias una, cambia la otra.
 */
export function revisarAtributos(atributos: Atributo[], elegidos: Elegidos) {
  const valores: Elegidos = {};
  const errores: Record<string, string> = {};
  for (const atributo of atributos) {
    const { id, falta, libre, varias } = atributo;
    const opciones = opcionesPara(atributo, atributos, valores);
    let suyos: string[];
    if (libre) {
      const texto = (elegidos[id]?.[0] ?? "").replace(/\s+/g, " ").trim();
      const clave = enPalabras(texto).join(" ");
      const conocida = opciones.find(({ palabras }) => palabras.includes(clave));
      suyos = texto ? [conocida?.id ?? texto] : [];
      if (texto.length > LARGO_LIBRE) errores[id] = `Usa ${LARGO_LIBRE} letras como máximo.`;
    } else {
      suyos = opciones.map((o) => o.id).filter((opcion) => elegidos[id]?.includes(opcion));
      if (!varias) suyos = suyos.slice(0, 1);
    }
    if (suyos.length) valores[id] = suyos;
    else if (falta && (libre || opciones.length)) errores[id] = falta;
  }
  return { valores, errores };
}

const buscarOpcion = ({ opciones }: Atributo, id: string) => opciones.find((o) => o.id === id);

/** Las respuestas escritas para leer: ["Mujer", "Hombre"], ["Nike"]. */
export const nombresDe = (atributo: Atributo, elegidos: Elegidos) =>
  (elegidos[atributo.id] ?? []).flatMap(
    (valor) => buscarOpcion(atributo, valor)?.nombre ?? (atributo.libre ? valor : []),
  );

/** Las mismas, como van en una oración: ["para mujer", "para hombre"]. */
export const frasesDe = (atributo: Atributo, elegidos: Elegidos) =>
  (elegidos[atributo.id] ?? []).flatMap((valor) => {
    const opcion = buscarOpcion(atributo, valor);
    return opcion?.frase ?? opcion?.nombre ?? (atributo.libre ? valor : []);
  });

export const conMayuscula = (frase: string) => frase[0].toUpperCase() + frase.slice(1);

/** Lo que va en las listas junto al estado: "Talla M". */
export const datosDeTarjeta = (atributos: Atributo[], elegidos: Elegidos) =>
  atributos
    .filter(({ en_tarjeta }) => en_tarjeta)
    .flatMap((atributo) => frasesDe(atributo, elegidos))
    .map(conMayuscula);

/** Todo lo respondido, con lo que se mira primero, como la talla, adelante. */
export const describirDatos = (atributos: Atributo[], elegidos: Elegidos) =>
  [...atributos]
    .sort((a, b) => Number(b.en_tarjeta) - Number(a.en_tarjeta))
    .map((atributo) => ({
      nombre: atributo.nombre,
      valor: nombresDe(atributo, elegidos).join(", "),
    }))
    .filter(({ valor }) => valor);

/**
 * De lo guardado a lo que muestra el formulario: "levis" → "Levi's". Lo opcional que se
 * dejó vacío sigue vacío: el título no debe ponerle una marca que la persona quitó.
 */
export const paraEditar = (atributos: Atributo[], guardados: Elegidos): Elegidos =>
  Object.fromEntries(
    atributos
      .filter(({ id, falta }) => guardados[id] || !falta)
      .map((atributo) => [
        atributo.id,
        atributo.libre ? nombresDe(atributo, guardados) : (guardados[atributo.id] ?? []),
      ]),
  );
