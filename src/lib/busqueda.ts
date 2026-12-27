import { soloValidos, type Elegidos } from "./atributos";
import { atributoTipo, type Categoria } from "./categorias";
import { IDS_ESTADO, type Estado } from "./estados";

export const ORDENES = {
  recientes: "Más recientes",
  "precio-menor": "Precio: de menor a mayor",
  "precio-mayor": "Precio: de mayor a menor",
} as const;
export type Orden = keyof typeof ORDENES;

export const POR_PAGINA = 24;
const MAXIMO = 240;

/** Lo que se busca. Vive en la dirección para poder compartirla y volver atrás. */
export type Filtros = {
  texto: string;
  categoria?: string;
  /** Los datos que pide esa categoría: talla, marca… */
  atributos: Elegidos;
  estados: Estado[];
  distrito?: string;
  /** Además del distrito, incluye los que están cerca. */
  cercanos: boolean;
  /** En soles. */
  min?: number;
  max?: number;
  orden?: Orden;
  hasta: number;
};

export const SIN_FILTROS: Filtros = {
  texto: "",
  atributos: {},
  estados: [],
  cercanos: false,
  hasta: POR_PAGINA,
};

type Parametros = Record<string, string | string[] | undefined>;

/** Lee la dirección. Lo que no se entiende se ignora: nadie debe ver un error por un enlace. */
export function leerFiltros(parametros: Parametros, categorias: Categoria[]): Filtros {
  const uno = (clave: string) => [parametros[clave]].flat()[0]?.trim() || undefined;
  const conForma = (clave: string, forma: RegExp) => {
    const valor = uno(clave);
    return valor && forma.test(valor) ? valor : undefined;
  };
  const soles = (clave: string) => {
    const valor = conForma(clave, /^\d{1,6}$/);
    return valor && Number(valor) > 0 ? Number(valor) : undefined;
  };

  const varios = (clave: string) => [parametros[clave]].flat();

  const categoria = categorias.find(({ id }) => id === uno("categoria"));
  const pedidos = categoria?.atributos ?? [];
  const distrito = conForma("distrito", /^\d{6}$/);
  let [min, max] = [soles("min"), soles("max")];
  if (min && max && min > max) [min, max] = [max, min];
  const orden = uno("orden");
  const hasta = Number(conForma("hasta", /^\d{1,3}$/) ?? POR_PAGINA);

  return {
    texto: uno("q")?.slice(0, 100) ?? "",
    categoria: categoria?.id,
    atributos: soloValidos(pedidos, Object.fromEntries(pedidos.map(({ id }) => [id, varios(id)]))),
    estados: IDS_ESTADO.filter((estado) => varios("estado").includes(estado)),
    distrito,
    cercanos: Boolean(distrito && uno("cercanos")),
    min,
    max,
    orden: orden && Object.hasOwn(ORDENES, orden) ? (orden as Orden) : undefined,
    hasta: Math.min(Math.max(hasta, POR_PAGINA), MAXIMO),
  };
}

/** Lo contrario de `leerFiltros`. Deja fuera lo que está vacío. */
export function rutaBuscar(cambios: Partial<Filtros> = {}) {
  const filtros = { ...SIN_FILTROS, ...cambios };
  const parametros = new URLSearchParams();
  const poner = (clave: string, valor: string | number | undefined) => {
    if (valor) parametros.append(clave, String(valor));
  };
  poner("q", filtros.texto);
  poner("categoria", filtros.categoria);
  if (filtros.categoria) {
    for (const [atributo, opciones] of Object.entries(filtros.atributos ?? {})) {
      for (const opcion of opciones) poner(atributo, opcion);
    }
  }
  for (const estado of filtros.estados) poner("estado", estado);
  poner("distrito", filtros.distrito);
  if (filtros.distrito && filtros.cercanos) poner("cercanos", 1);
  poner("min", filtros.min);
  poner("max", filtros.max);
  poner("orden", filtros.orden);
  if (filtros.hasta > POR_PAGINA) poner("hasta", filtros.hasta);
  return parametros.size ? `/buscar?${parametros}` : "/buscar";
}

/** Dónde empieza una categoría: ropa y moda tiene su propia portada. */
export const rutaCategoria = (id: string) =>
  id === "ropa" ? "/ropa" : rutaBuscar({ categoria: id });

/** Lo más parecido a algo: su mismo tipo, si su categoría los separa, o su categoría. */
export function rutaParecidas(categoria: Categoria, { tipo }: Elegidos) {
  return atributoTipo(categoria) && tipo
    ? rutaBuscar({ categoria: categoria.id, atributos: { tipo } })
    : rutaCategoria(categoria.id);
}

export const quedanMas = (filtros: Filtros, total: number) =>
  total > filtros.hasta && filtros.hasta < MAXIMO;
