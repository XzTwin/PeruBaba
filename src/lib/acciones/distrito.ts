"use server";

import { cookies } from "next/headers";

const UN_ANIO = 365 * 24 * 60 * 60;

/** Para quien mira sin cuenta: recuerda su distrito en este celular. Vacío, lo olvida. */
export async function elegirDistrito(datos: FormData) {
  const distrito = datos.get("distrito");
  const galletas = await cookies();
  if (typeof distrito === "string" && /^\d{6}$/.test(distrito)) {
    galletas.set("distrito", distrito, { maxAge: UN_ANIO, httpOnly: true, sameSite: "lax" });
  } else {
    galletas.delete("distrito");
  }
}
