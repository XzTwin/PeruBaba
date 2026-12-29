import { formatearFecha, formatearHora, formatearPrecio } from "./formato";
import { EMPRESA } from "./legal";
import { MARCA } from "./marca";
import type { Database } from "./supabase/tipos";

/** Una hoja del Libro de Reclamaciones, con los nombres que tiene en la base. */
export type HojaDeReclamo = Omit<
  Database["public"]["Tables"]["reclamos"]["Row"],
  "id" | "respondido_por" | "copia_enviada_en" | "respuesta_enviada_en"
>;

export const DOCUMENTOS = {
  dni: "DNI",
  ce: "Carné de extranjería",
  pasaporte: "Pasaporte",
} as const;
export type Documento = keyof typeof DOCUMENTOS;

/** Lo que significan según la hoja oficial y, para quien elige, dicho en simple. */
export const TIPOS_DE_RECLAMO = {
  reclamo: {
    nombre: "Reclamo",
    enSimple: "El servicio o el producto no fue como debía.",
    significa: "Disconformidad relacionada a los productos o servicios.",
  },
  queja: {
    nombre: "Queja",
    enSimple: "Te atendimos mal, o te molestó otra cosa.",
    significa:
      "Disconformidad no relacionada a los productos o servicios; o, malestar o descontento respecto a la atención al público.",
  },
} as const;
export type TipoReclamo = keyof typeof TIPOS_DE_RECLAMO;

/** "000012-2026" */
export const numerar = ({ numero, anio }: Pick<HojaDeReclamo, "numero" | "anio">) =>
  `${String(numero).padStart(6, "0")}-${anio}`;

export const NOTA_DE_PLAZO =
  "Respondemos en un plazo no mayor a quince (15) días hábiles, que no se puede extender.";
export const NOTA_DE_INDECOPI =
  "La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el INDECOPI.";

type Dato = [nombre: string, valor: string];

/** La hoja por partes, en el orden de la oficial. Igual en la pantalla y en el correo. */
export function leerHoja(hoja: HojaDeReclamo): { titulo: string; datos: Dato[] }[] {
  const tipo = TIPOS_DE_RECLAMO[hoja.tipo as TipoReclamo];
  const partes: { titulo: string; datos: [string, string | null | false][] }[] = [
    {
      titulo: "Proveedor",
      datos: [
        ["Nombre", `${MARCA.nombre}, de ${EMPRESA.razonSocial}`],
        ["RUC", EMPRESA.ruc],
        ["Dirección", EMPRESA.domicilio],
      ],
    },
    {
      titulo: "1. Quién reclama",
      datos: [
        ["Nombre", hoja.nombre],
        [DOCUMENTOS[hoja.documento_tipo as Documento], hoja.documento],
        ["Correo", hoja.correo],
        ["Teléfono", hoja.telefono],
        ["Domicilio", hoja.domicilio],
        ["Padre, madre o apoderado", hoja.apoderado],
      ],
    },
    {
      titulo: "2. Sobre qué",
      datos: [
        [
          hoja.bien === "servicio" ? "Servicio" : "Producto",
          hoja.descripcion ??
            (hoja.bien === "servicio" ? `La app ${MARCA.nombre}` : `Comprado o vendido en ${MARCA.nombre}`),
        ],
        ["Monto reclamado", hoja.monto_centimos !== null && formatearPrecio(hoja.monto_centimos)],
      ],
    },
    {
      titulo: `3. ${tipo.nombre}`,
      datos: [
        ["Detalle", hoja.detalle],
        ["Pedido", hoja.pedido],
        ["Pide la respuesta", hoja.por_carta ? "Por carta y por correo" : "Por correo"],
      ],
    },
    {
      titulo: "4. Respuesta del proveedor",
      datos:
        hoja.respuesta && hoja.respondido_en
          ? [
              ["Fecha", formatearFecha(hoja.respondido_en)],
              ["Respuesta", hoja.respuesta],
            ]
          : [["Se responde hasta el", formatearFecha(hoja.responder_hasta)]],
    },
  ];
  return partes.map(({ titulo, datos }) => ({
    titulo,
    datos: datos.filter((dato): dato is Dato => !!dato[1]),
  }));
}

/** "28 de diciembre de 2026, 10:42 a. m." */
export const presentadaEl = ({ creado_en }: Pick<HojaDeReclamo, "creado_en">) =>
  `${formatearFecha(creado_en)}, ${formatearHora(creado_en)}`;
