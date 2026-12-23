import { z } from "zod";

/**
 * Las mismas reglas se usan en el celular (para avisar al momento) y en el
 * servidor (para que nadie se las salte). La base de datos las repite en
 * supabase/migrations: si cambias una, cambia la otra.
 */
export const esquemaCorreo = z.email("Revisa tu correo. Debe ser como nombre@gmail.com.");

export const esquemaPerfil = z.object({
  nombre: z
    .string()
    .transform((texto) => texto.replace(/\s+/g, " ").trim())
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

/** Primer error de cada campo, listo para mostrar. */
export function erroresPorCampo(error: z.ZodError): ErroresPerfil {
  const { fieldErrors } = z.flattenError(error) as {
    fieldErrors: Record<string, string[] | undefined>;
  };
  return Object.fromEntries(
    Object.entries(fieldErrors).map(([campo, mensajes]) => [campo, mensajes?.[0]]),
  );
}
