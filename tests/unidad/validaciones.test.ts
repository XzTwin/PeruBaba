import { describe, expect, it } from "vitest";

import type { Categoria } from "@/lib/categorias";
import {
  erroresPorCampo,
  esquemaDni,
  esquemaMedida,
  esquemaPerfil,
  esquemaReclamo,
  esquemaResena,
  revisarPublicacion,
  type DatosPublicacion,
  type DatosReclamo,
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

describe("esquemaResena", () => {
  const revisarResena = (estrellas: number | undefined, texto = "") => {
    const { data, error } = esquemaResena.safeParse({ estrellas, texto });
    return data ?? erroresPorCampo(error!);
  };

  it("el texto es opcional; las estrellas, no", () => {
    expect(revisarResena(5)).toEqual({ estrellas: 5, texto: "" });
    expect(revisarResena(4, " Puntual \n y amable ")).toEqual({ estrellas: 4, texto: "Puntual y amable" });
    expect(revisarResena(undefined)).toEqual({ estrellas: "Elige de 1 a 5 estrellas." });
    expect(revisarResena(6)).toHaveProperty("estrellas");
    expect(revisarResena(3, "a".repeat(301))).toEqual({ texto: "Usa 300 letras como máximo." });
  });

  it.each([
    "Llámame al 987 654 321",
    "Escríbeme a ana@example.com",
    "Mira www.otra-tienda.example",
    "Vean http://localhost:3000/p/lampara-7f3k9m2q",
    "Serie 123456789",
  ])("no acepta contactos ni enlaces: %s", (texto) =>
    expect(revisarResena(5, texto)).toEqual({ texto: expect.stringMatching(/^Quita el teléfono/) }),
  );

  it.each(["Pagué S/ 1,250 y valió la pena", "Nos vimos el 24/12/2026 a las 4:30 p. m."])(
    "acepta números que no son un teléfono: %s",
    (texto) => expect(revisarResena(5, texto)).toEqual({ estrellas: 5, texto }),
  );
});

describe("esquemaDni y esquemaMedida", () => {
  it("acepta el DNI con espacios y rechaza el incompleto", () => {
    expect(esquemaDni.parse("12 345 678")).toBe("12345678");
    expect(esquemaDni.safeParse("1234567").success).toBe(false);
  });

  it("para retirar o suspender hay que decir por qué", () => {
    const { error } = esquemaMedida.safeParse({ medida: "retirar", explicacion: " " });
    expect(erroresPorCampo(error!)).toEqual({
      explicacion: "Escribe por qué: es lo que va a leer esa persona.",
    });
    expect(esquemaMedida.safeParse({ medida: "ninguna", explicacion: "" }).success).toBe(true);
    expect(esquemaMedida.safeParse({ medida: "borrar", explicacion: "Porque sí" }).success).toBe(false);
  });
});

describe("esquemaReclamo", () => {
  const vacio: Record<keyof DatosReclamo, unknown> = {
    nombre: "", documento_tipo: "dni", documento: "", correo: "", telefono: "", domicilio: "",
    por_carta: false, apoderado: null, bien: "", descripcion: "", monto_centimos: "", tipo: "",
    detalle: "", pedido: "",
  };
  const bueno = {
    ...vacio, nombre: " Gladys  Huerta ", documento: "12 345.678", correo: "gladys@demo.test",
    bien: "servicio", tipo: "queja", detalle: "Nadie me contestó.\r\n\r\n\r\n\r\nVan dos semanas.",
  };
  const revisarReclamo = (cambios: Partial<Record<keyof DatosReclamo, unknown>>, base = bueno as object) => {
    const { data, error } = esquemaReclamo.safeParse({ ...base, ...cambios });
    return data ?? erroresPorCampo(error!);
  };

  it("ordena lo escrito y deja como null lo que no se llenó", () => {
    expect(revisarReclamo({})).toEqual({
      nombre: "Gladys Huerta", documento_tipo: "dni", documento: "12345678", correo: "gladys@demo.test",
      telefono: null, domicilio: null, por_carta: false, apoderado: null, bien: "servicio",
      descripcion: null, monto_centimos: null, tipo: "queja",
      detalle: "Nadie me contestó.\n\nVan dos semanas.", pedido: null,
    });
  });

  it("dice de una vez todo lo que falta", () => {
    const errores = revisarReclamo({ por_carta: true, apoderado: "" }, vacio);
    expect(Object.keys(errores).sort()).toEqual([
      "apoderado", "bien", "correo", "detalle", "documento", "domicilio", "nombre", "tipo",
    ]);
  });

  it.each([
    ["dni", "1234567", "El DNI tiene 8 números."],
    ["ce", "12", "Revisa el número de tu carné de extranjería."],
    ["pasaporte", "??", "Revisa el número de tu pasaporte."],
  ])("explica el error de cada documento: %s", (documento_tipo, documento, mensaje) => {
    expect(revisarReclamo({ documento_tipo, documento })).toEqual({ documento: mensaje });
  });

  it("entiende el monto como la gente lo escribe", () => {
    expect(revisarReclamo({ monto_centimos: "S/ 1,250.50" })).toMatchObject({ monto_centimos: 125050 });
    expect(revisarReclamo({ monto_centimos: "bastante" })).toHaveProperty("monto_centimos", expect.stringMatching(/^Escribe el monto/));
  });

  it("pasaporte con letras, en mayúsculas", () => {
    expect(revisarReclamo({ documento_tipo: "pasaporte", documento: "ab-123456" })).toMatchObject({ documento: "AB123456" });
  });
});

describe("revisarPublicacion", () => {
  const foto = "0f8fad5b-d9cb-469f-a165-70867728950e_960x1280";
  const buena: DatosPublicacion = {
    fotos: [foto],
    titulo: "  Lámpara   de mesa ",
    precio: "S/ 1,250",
    categoria: "hogar",
    atributos: {},
    estado: "buen-estado",
    detalle: "",
    descripcion: "Con foco.\r\n\r\n\r\n\r\nCasi nueva. ",
  };
  const talla = {
    id: "talla",
    falta: "Elige la talla.",
    opciones: [{ id: "m", nombre: "M", palabras: [], grupos: null, muestra: null }],
  };
  const categorias = [
    { id: "hogar", atributos: [] },
    { id: "ropa", atributos: [talla] },
  ] as unknown as Categoria[];
  const revisar = (cambios: Partial<Record<keyof DatosPublicacion, unknown>>) => {
    const { datos, errores } = revisarPublicacion({ ...buena, ...cambios }, categorias);
    return datos ?? errores;
  };

  it("ordena lo que se escribió", () => {
    expect(revisar({})).toEqual({
      ...buena,
      titulo: "Lámpara de mesa",
      precio: 125000,
      descripcion: "Con foco.\n\nCasi nueva.",
    });
  });

  it("explica todo lo que falta de una vez", () => {
    expect(
      revisar({ fotos: [], titulo: "", precio: "", categoria: null, estado: null }),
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
    expect(revisar({ precio })).toEqual({ precio: mensaje });
  });

  it("con detalles, pide contarlos", () => {
    const pedido = { detalle: "Cuenta qué detalle tiene. Así nadie se lleva una sorpresa." };
    expect(revisar({ estado: "con-detalles" })).toEqual(pedido);
    expect(revisar({ estado: "con-detalles", detalle: "Una raya" })).toMatchObject({
      detalle: "Una raya",
    });
    expect(revisar({ estado: "con-detalles", titulo: "" })).toMatchObject(pedido);
  });

  it("revisa también lo que pide la categoría, junto con lo demás", () => {
    expect(revisar({ categoria: "ropa", titulo: "" })).toEqual({
      titulo: "Escribe qué vendes. Por ejemplo: Mesa de madera.",
      talla: "Elige la talla.",
    });
    expect(revisar({ categoria: "ropa", atributos: { talla: ["m"], x: ["y"] } })).toMatchObject({
      atributos: { talla: ["m"] },
    });
    // Lo que no pide su categoría no se guarda.
    expect(revisar({ atributos: { talla: ["m"] } })).toMatchObject({ atributos: {} });
    expect(revisar({ categoria: "inventada" })).toEqual({ categoria: "Elige una categoría." });
  });

  it.each([undefined, null, "m", { talla: "m" }, { talla: [1] }])(
    "no se cae si los datos llegan mal: %j",
    (atributos) => {
      expect(revisar({ categoria: "ropa", atributos })).toMatchObject({ talla: "Elige la talla." });
    },
  );

  it("no acepta fotos con nombres inventados", () => {
    expect(revisar({ fotos: ["../otra-persona/foto.jpg"] })).toHaveProperty("fotos");
    expect(revisar({ fotos: Array(9).fill(foto) })).toHaveProperty("fotos");
  });
});
