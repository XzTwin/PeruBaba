import { z } from "zod";

import { revisarAtributos } from "./atributos";
import type { Categoria } from "./categorias";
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
const enParrafos = z.string().transform((texto) =>
  texto.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim(),
);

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

export const LARGO_MENSAJE = 1000;

export const esquemaMensaje = enParrafos.pipe(z.string().min(1).max(LARGO_MENSAJE));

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
