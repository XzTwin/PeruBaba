import { describe, expect, it } from "vitest";

import { erroresPorCampo, esquemaPerfil } from "@/lib/validaciones";

const revisar = (datos: { nombre: string; distritoId: string }) => {
  const resultado = esquemaPerfil.safeParse(datos);
  return resultado.success ? resultado.data : erroresPorCampo(resultado.error);
};

describe("esquemaPerfil", () => {
  it("ordena los espacios del nombre", () => {
    expect(revisar({ nombre: "  Ana   Flores ", distritoId: "150116" })).toEqual({
      nombre: "Ana Flores",
      distritoId: "150116",
    });
  });

  it("explica todo lo que falta de una vez", () => {
    expect(revisar({ nombre: " ", distritoId: "" })).toEqual({
      nombre: "Escribe tu nombre.",
      distritoId: "Elige tu distrito.",
    });
  });

  it.each(["Ana 987654321", "ana@correo.com", "web.com/ana", "<b>Ana</b>"])(
    "no acepta teléfonos ni enlaces en el nombre: %s",
    (nombre) => {
      expect(revisar({ nombre, distritoId: "150116" })).toEqual({
        nombre: "Escribe solo tu nombre, sin números ni enlaces.",
      });
    },
  );

  it.each(["José", "María de los Ángeles", "Ñusta Yupanqui", "O'Brien", "Jean-Paul", "D. Ramos"])(
    "acepta nombres reales: %s",
    (nombre) => expect(revisar({ nombre, distritoId: "150116" })).toMatchObject({ nombre }),
  );
});
