import { z } from "zod";

import { revisarAtributos } from "./atributos";
import type { Categoria } from "./categorias";
import { LARGO_MENSAJE, limpiarParrafos } from "./chat/mensajes";
import { buscarAlerta, partirEnTrozos } from "./chat/seguridad";
import { IDS_ESTADO } from "./estados";
import { leerPrecio } from "./formato";
import { MAX_FOTOS, NOMBRE_DE_FOTO } from "./fotos";

/**
 * Las mismas reglas se usan en el celular (para avisar al momento) y en el
 * servidor (para que nadie se las salte). La base de datos las repite en
 * supabase/migrations: si cambias una, cambia la otra.
 */
export const esquemaCorreo = z.email("Revisa tu correo. Debe ser como nombre@gmail.com.");

const enUnaLinea = z.string().transform((texto) => texto.replace(/\s+/g, " ").trim());
const enParrafos = z.string().transform(limpiarParrafos);

export const esquemaPerfil = z.object({
  nombre: enUnaLinea
    .pipe(
      z
        .string()
        .min(2, "Escribe tu nombre.")
        .max(40, "Usa 40 letras como máximo.")
        .regex(/^[^0-9@/\\<>]+$/, "Escribe solo tu nombre, sin números ni enlaces."),
    ),
  distritoId: z.string().regex(/^\d{6}$/, "Elige tu distrito."),
});

export type ErroresPerfil = Partial<Record<keyof z.input<typeof esquemaPerfil>, string>>;

export const esquemaMensaje = enParrafos.pipe(z.string().min(1).max(LARGO_MENSAJE));

/** Para lo que lee cualquiera. */
const sinContactos = (texto: string) =>
  !buscarAlerta(texto) &&
  partirEnTrozos(texto).every(({ enlace }) => !enlace) &&
  !/\d{9}/.test(texto.replace(/[\s.-]/g, ""));

export const LARGO_RESENA = 300;

export const esquemaResena = z.object({
  estrellas: z.number("Elige de 1 a 5 estrellas.").int().min(1).max(5),
  texto: enUnaLinea.pipe(
    z
      .string()
      .max(LARGO_RESENA, `Usa ${LARGO_RESENA} letras como máximo.`)
      .refine(
        sinContactos,
        "Quita el teléfono, el correo o el enlace: esto lo puede leer cualquiera.",
      ),
  ),
});

export const LARGO_REPORTE = 500;

export const esquemaReporte = z
  .object({
    motivo: z.enum(["estafa", "prohibido", "falso", "maltrato", "suplanta", "otro"], "Elige un motivo."),
    detalle: enParrafos.pipe(z.string().max(LARGO_REPORTE, `Usa ${LARGO_REPORTE} letras como máximo.`)),
  })
  .refine(({ motivo, detalle }) => detalle.length >= 3 || (motivo !== "otro" && !detalle), {
    path: ["detalle"],
    error: "Cuéntanos qué pasó.",
  });

/** Los 8 números, aunque los escriban con espacios. */
export const esquemaDni = z
  .string()
  .transform((texto) => texto.replace(/\D/g, ""))
  .pipe(z.string().length(8, "Escribe los 8 números del DNI."));

export const LARGO_EXPLICACION = 300;

/** Lo que decide un administrador sobre un reporte. */
export const esquemaMedida = z
  .object({
    medida: z.enum(["ninguna", "retirar", "suspender"], "Elige qué hacer."),
    explicacion: enParrafos.pipe(
      z.string().max(LARGO_EXPLICACION, `Usa ${LARGO_EXPLICACION} letras como máximo.`),
    ),
  })
  .refine(({ medida, explicacion }) => medida === "ninguna" || explicacion.length >= 3, {
    path: ["explicacion"],
    error: "Escribe por qué: es lo que va a leer esa persona.",
  });

export const LARGO_RESPUESTA = 5000;

export const esquemaRespuesta = enParrafos.pipe(
  z
    .string()
    .min(10, "Escribe tu respuesta.")
    .max(LARGO_RESPUESTA, `Usa ${LARGO_RESPUESTA} letras como máximo.`),
);

/** Lo que se puede dejar vacío queda como null. */
const siEscribe = (limpio: typeof enUnaLinea, esquema: z.ZodString) =>
  limpio.transform((texto) => texto || null).pipe(esquema.nullable());

const DOCUMENTO_VALIDO = {
  dni: { formato: /^\d{8}$/, mensaje: "El DNI tiene 8 números." },
  ce: { formato: /^[A-Z0-9]{8,12}$/, mensaje: "Revisa el número de tu carné de extranjería." },
  pasaporte: { formato: /^[A-Z0-9]{5,15}$/, mensaje: "Revisa el número de tu pasaporte." },
} as const;

export const LARGO_RECLAMO = 3000;
export const LARGO_PEDIDO = 1000;

/** Una hoja del Libro de Reclamaciones. Los nombres son los de la base. */
export const esquemaReclamo = z
  .object({
    nombre: enUnaLinea.pipe(
      z.string().min(3, "Escribe tu nombre y tus apellidos.").max(100, "Usa 100 letras como máximo."),
    ),
    documento_tipo: z.enum(["dni", "ce", "pasaporte"]),
    documento: z.string().transform((texto) => texto.replace(/[\s.-]/g, "").toUpperCase()),
    correo: enUnaLinea.pipe(esquemaCorreo.max(254)),
    telefono: siEscribe(
      enUnaLinea,
      z.string().regex(/^[0-9+ ()-]{6,20}$/, "Revisa tu teléfono. Por ejemplo: 987 654 321."),
    ),
    domicilio: siEscribe(
      enUnaLinea,
      z.string().min(5, "Escribe tu dirección completa.").max(200, "Usa 200 letras como máximo."),
    ),
    por_carta: z.boolean(),
    /** Null si es mayor de edad. */
    apoderado: enUnaLinea
      .pipe(
        z
          .string()
          .min(3, "Escribe el nombre de tu padre, madre o apoderado.")
          .max(100, "Usa 100 letras como máximo."),
      )
      .nullable(),
    bien: z.enum(["servicio", "producto"], "Elige una de las dos."),
    descripcion: siEscribe(enUnaLinea, z.string().max(300, "Usa 300 letras como máximo.")),
    monto_centimos: z.string().transform((texto, contexto) => {
      if (!texto.trim()) return null;
      const centimos = leerPrecio(texto);
      if (centimos !== null && centimos >= 1 && centimos <= 99_999_900) return centimos;
      contexto.addIssue({
        code: "custom",
        message: "Escribe el monto en números, o déjalo vacío. Por ejemplo: 65.",
      });
      return null;
    }),
    tipo: z.enum(["reclamo", "queja"], "Elige una de las dos."),
    detalle: enParrafos.pipe(
      z
        .string()
        .min(10, "Cuéntanos qué pasó.")
        .max(LARGO_RECLAMO, `Usa ${LARGO_RECLAMO} letras como máximo.`),
    ),
    pedido: siEscribe(
      enParrafos,
      z.string().max(LARGO_PEDIDO, `Usa ${LARGO_PEDIDO} letras como máximo.`),
    ),
  })
  // Se revisan aunque falte otra cosa: así los errores salen todos de una vez.
  .refine(
    ({ documento_tipo, documento }) => DOCUMENTO_VALIDO[documento_tipo]?.formato.test(documento),
    {
      path: ["documento"],
      error: ({ input }) =>
        DOCUMENTO_VALIDO[(input as { documento_tipo: keyof typeof DOCUMENTO_VALIDO }).documento_tipo]
          ?.mensaje,
      when: () => true,
    },
  )
  .refine(({ por_carta, domicilio }) => !por_carta || domicilio !== null, {
    path: ["domicilio"],
    error: "Escribe tu dirección para enviarte la carta.",
    when: () => true,
  });

export type DatosReclamo = z.input<typeof esquemaReclamo>;

export const LARGO_TITULO = 70;
export const LARGO_DETALLE = 300;
export const LARGO_DESCRIPCION = 1500;

/** Lo que se escribe al publicar o editar. El precio llega como lo tecleó la persona. */
export const esquemaPublicacion = z
  .object({
    fotos: z
      .array(z.string().regex(NOMBRE_DE_FOTO))
      .min(1, "Agrega al menos una foto.")
      .max(MAX_FOTOS, `Entran hasta ${MAX_FOTOS} fotos.`),
    titulo: enUnaLinea.pipe(
      z
        .string()
        .min(3, "Escribe qué vendes. Por ejemplo: Mesa de madera.")
        .max(LARGO_TITULO, `Usa ${LARGO_TITULO} letras como máximo.`),
    ),
    precio: z.string().transform((texto, contexto) => {
      const centimos = leerPrecio(texto);
      const mensaje =
        centimos === null
          ? "Escribe el precio en números. Por ejemplo: 65."
          : centimos < 100
            ? "El precio mínimo es S/ 1."
            : centimos > 99_999_900
              ? "Ese precio es muy alto. Revisa los ceros."
              : null;
      if (mensaje) contexto.addIssue({ code: "custom", message: mensaje });
      return centimos ?? 0;
    }),
    categoria: z.string("Elige una categoría.").regex(/^[a-z-]{1,40}$/, "Elige una categoría."),
    atributos: z.record(z.string(), z.array(z.string())).default({}),
    estado: z.enum(IDS_ESTADO, "Elige en qué estado está."),
    detalle: enUnaLinea.pipe(z.string().max(LARGO_DETALLE, `Usa ${LARGO_DETALLE} letras como máximo.`)),
    descripcion: enParrafos.pipe(
      z.string().max(LARGO_DESCRIPCION, `Usa ${LARGO_DESCRIPCION} letras como máximo.`),
    ),
  })
  .superRefine(({ estado, detalle }, contexto) => {
    if (estado === "con-detalles" && detalle.length < 5) {
      contexto.addIssue({
        code: "custom",
        path: ["detalle"],
        message: "Cuenta qué detalle tiene. Así nadie se lleva una sorpresa.",
      });
    }
  });

export type DatosPublicacion = z.input<typeof esquemaPublicacion>;
/** Por campo. Los datos que pide cada categoría usan su id: "talla", "marca". */
export type ErroresPublicacion = Record<string, string | undefined>;

/** Revisa lo de siempre y lo que pide la categoría, y junta los errores. */
export function revisarPublicacion(
  datos: Partial<Record<keyof DatosPublicacion, unknown>>,
  categorias: Categoria[],
) {
  const comun = esquemaPublicacion.safeParse(datos);
  const categoria = categorias.find(({ id }) => id === datos.categoria);
  const elegidos = esquemaPublicacion.shape.atributos.safeParse(datos.atributos).data ?? {};
  const { valores, errores } = revisarAtributos(categoria?.atributos ?? [], elegidos);
  if (!categoria) errores.categoria = "Elige una categoría.";

  if (comun.success && Object.keys(errores).length === 0) {
    return { datos: { ...comun.data, atributos: valores } };
  }
  return { errores: { ...(comun.error && erroresPorCampo(comun.error)), ...errores } };
}

/** Primer error de cada campo, listo para mostrar. */
export function erroresPorCampo(error: z.ZodError): Record<string, string | undefined> {
  const { fieldErrors } = z.flattenError(error) as {
    fieldErrors: Record<string, string[] | undefined>;
  };
  return Object.fromEntries(
    Object.entries(fieldErrors).map(([campo, mensajes]) => [campo, mensajes?.[0]]),
  );
}
