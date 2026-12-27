import { describe, expect, it } from "vitest";

import {
  erroresPorCampo,
  esquemaPerfil,
  esquemaPublicacion,
  type DatosPublicacion,
} from "@/lib/validaciones";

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

describe("esquemaPublicacion", () => {
  const foto = "0f8fad5b-d9cb-469f-a165-70867728950e_960x1280";
  const buena: DatosPublicacion = {
    fotos: [foto],
    titulo: "  Lámpara   de mesa ",
    precio: "S/ 1,250",
    categoria: "hogar",
    estado: "buen-estado",
    detalle: "",
    descripcion: "Con foco.\r\n\r\n\r\n\r\nCasi nueva. ",
  };
  const revisarPublicacion = (cambios: Partial<Record<keyof DatosPublicacion, unknown>>) => {
    const resultado = esquemaPublicacion.safeParse({ ...buena, ...cambios });
    return resultado.success ? resultado.data : erroresPorCampo(resultado.error);
  };

  it("ordena lo que se escribió", () => {
    expect(revisarPublicacion({})).toEqual({
      ...buena,
      titulo: "Lámpara de mesa",
      precio: 125000,
      descripcion: "Con foco.\n\nCasi nueva.",
    });
  });

  it("explica todo lo que falta de una vez", () => {
    expect(
      revisarPublicacion({ fotos: [], titulo: "", precio: "", categoria: null, estado: null }),
    ).toEqual({
      fotos: "Agrega al menos una foto.",
      titulo: "Escribe qué vendes. Por ejemplo: Mesa de madera.",
      precio: "Escribe el precio en números. Por ejemplo: 65.",
      categoria: "Elige una categoría.",
      estado: "Elige en qué estado está.",
    });
  });

  it.each([
    ["0.50", "El precio mínimo es S/ 1."],
    ["1000000", "Ese precio es muy alto. Revisa los ceros."],
  ])("precio %s: %s", (precio, mensaje) => {
    expect(revisarPublicacion({ precio })).toEqual({ precio: mensaje });
  });

  it("con detalles, pide contarlos", () => {
    const pedido = { detalle: "Cuenta qué detalle tiene. Así nadie se lleva una sorpresa." };
    expect(revisarPublicacion({ estado: "con-detalles" })).toEqual(pedido);
    expect(revisarPublicacion({ estado: "con-detalles", detalle: "Una raya" })).toMatchObject({
      detalle: "Una raya",
    });
    expect(revisarPublicacion({ estado: "con-detalles", titulo: "" })).toMatchObject(pedido);
  });

  it("no acepta fotos con nombres inventados", () => {
    expect(revisarPublicacion({ fotos: ["../otra-persona/foto.jpg"] })).toHaveProperty("fotos");
    expect(revisarPublicacion({ fotos: Array(9).fill(foto) })).toHaveProperty("fotos");
  });
});
