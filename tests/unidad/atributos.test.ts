import { describe, expect, it } from "vitest";

import {
  agrupar,
  completarAtributos,
  datosDeTarjeta,
  describirDatos,
  opcionesPara,
  paraEditar,
  porPreguntar,
  revisarAtributos,
  soloConVenta,
  soloValidos,
  type Atributo,
  type Elegidos,
  type Opcion,
} from "@/lib/atributos";
import { describirCategoria, type Categoria } from "@/lib/categorias";
import { primeraEn } from "@/lib/palabras";

const opcion = (id: string, nombre: string, extra: Partial<Opcion> = {}): Opcion => ({
  id,
  nombre,
  frase: null,
  palabras: [id],
  grupos: null,
  muestra: null,
  ...extra,
});
const atributo = (id: string, opciones: Opcion[], extra: Partial<Atributo> = {}): Atributo => ({
  id,
  nombre: id,
  pregunta: `¿${id}?`,
  ayuda: null,
  falta: `Falta ${id}.`,
  varias: false,
  libre: false,
  en_tarjeta: false,
  opciones,
  ...extra,
});

// Una versión pequeña de lo que la base trae para la ropa.
const genero = atributo(
  "genero",
  [
    opcion("mujer", "Mujer", { frase: "para mujer", muestra: ["letras", "calzado"] }),
    opcion("nina", "Niña", { frase: "para niña", muestra: ["edad", "calzado-ninos", "calzado"] }),
  ],
  { varias: true },
);
const tipo = atributo("tipo", [
  opcion("polos", "Polos y tops", { palabras: ["polo"], muestra: ["letras", "edad"] }),
  opcion("botas", "Botas", { palabras: ["bota"], muestra: ["calzado", "calzado-ninos"] }),
  opcion("carteras", "Carteras", { palabras: ["cartera"], muestra: [] }),
]);
const talla = atributo(
  "talla",
  [
    opcion("m", "M", { frase: "talla M", palabras: ["talla m"], grupos: ["letras"] }),
    opcion("36", "36", { frase: "talla 36", palabras: ["talla 36"], grupos: ["calzado"] }),
    opcion("8", "8", { frase: "talla 8", palabras: ["talla 8"], grupos: ["edad"] }),
    opcion("28", "28", { palabras: ["talla 28"], grupos: ["calzado-ninos"] }),
    opcion("otra", "Otra", { palabras: [], grupos: ["letras", "calzado", "edad", "calzado-ninos"] }),
  ],
  { en_tarjeta: true },
);
const marca = atributo(
  "marca",
  [opcion("levis", "Levi's"), opcion("nike", "Nike")],
  { falta: null, libre: true },
);
const ROPA = [genero, tipo, talla, marca];

const tallasPara = (elegidos: Elegidos) => opcionesPara(talla, ROPA, elegidos).map(({ id }) => id);

describe("qué se pregunta", () => {
  it("ofrece solo las tallas que van con la persona y la prenda", () => {
    expect(tallasPara({ genero: ["mujer"], tipo: ["polos"] })).toEqual(["m", "otra"]);
    expect(tallasPara({ genero: ["nina"], tipo: ["polos"] })).toEqual(["8", "otra"]);
    expect(tallasPara({ genero: ["mujer", "nina"], tipo: ["polos"] })).toEqual(["m", "8", "otra"]);
    expect(tallasPara({ genero: ["mujer"], tipo: ["botas"] })).toEqual(["36", "otra"]);
    expect(tallasPara({ genero: ["mujer"], tipo: ["carteras"] })).toEqual([]);
    expect(tallasPara({})).toEqual(["m", "36", "8", "28", "otra"]);
  });

  it("si es para niña, primero salen las tallas de niña", () => {
    const grupos = (elegidos: Elegidos) =>
      agrupar(opcionesPara(talla, ROPA, elegidos)).map(({ titulo }) => titulo);
    expect(grupos({ genero: ["nina"], tipo: ["botas"] })).toEqual(["calzado-ninos", "calzado", null]);
    expect(grupos({ genero: ["mujer", "nina"] })).toEqual([
      "letras",
      "calzado",
      "edad",
      "calzado-ninos",
      null,
    ]);
  });

  it("la talla espera a saber para quién y qué prenda es, y una cartera no la pide", () => {
    const pregunta = (elegidos: Elegidos) => porPreguntar(ROPA, elegidos).map(({ id }) => id);
    expect(pregunta({})).toEqual(["genero", "tipo", "marca"]);
    expect(pregunta({ tipo: ["polos"] })).toEqual(["genero", "tipo", "marca"]);
    expect(pregunta({ genero: ["mujer"], tipo: ["polos"] })).toEqual([
      "genero",
      "tipo",
      "talla",
      "marca",
    ]);
    expect(pregunta({ genero: ["mujer"], tipo: ["carteras"] })).toEqual(["genero", "tipo", "marca"]);
  });

  it("separa las tallas en grupos y deja al final las que valen para varios", () => {
    expect(agrupar(talla.opciones).map(({ titulo }) => titulo)).toEqual([
      "letras",
      "calzado",
      "edad",
      "calzado-ninos",
      null,
    ]);
    const deUnSoloGrupo = opcionesPara(talla, ROPA, { genero: ["mujer"], tipo: ["polos"] });
    expect(agrupar(deUnSoloGrupo)).toEqual([{ titulo: null, opciones: deUnSoloGrupo }]);
  });
});

describe("lo que ya dice el título", () => {
  const completar = (titulo: string, aMano: Elegidos = {}) => completarAtributos(ROPA, aMano, titulo);

  it("se marca solo", () => {
    expect(completar("Polo LEVI'S de mujer, talla M")).toEqual({
      genero: ["mujer"],
      tipo: ["polos"],
      talla: ["m"],
      marca: ["Levi's"],
    });
    expect(completar("Mesa de noche")).toEqual({});
  });

  it("no marca una talla que no va con la prenda", () => {
    expect(completar("Cartera de mujer talla M")).toEqual({ genero: ["mujer"], tipo: ["carteras"] });
  });

  it("manda lo que la persona eligió, también si lo dejó vacío", () => {
    expect(completar("Polo de mujer talla M", { genero: ["nina"] })).toEqual({
      genero: ["nina"],
      tipo: ["polos"],
    });
    expect(completar("Polo Nike", { marca: [""] })).toMatchObject({ marca: [""] });
    expect(completar("Polo de mujer", { genero: [] })).toMatchObject({ genero: [] });
  });

  it("si lo elegido deja de ir con la prenda, se suelta", () => {
    expect(completar("Botas", { genero: ["mujer"], talla: ["m"] })).toEqual({
      genero: ["mujer"],
      tipo: ["botas"],
    });
  });
});

describe("antes de guardar", () => {
  it("dice todo lo que falta de una vez", () => {
    expect(revisarAtributos(ROPA, {}).errores).toEqual({
      genero: "Falta genero.",
      tipo: "Falta tipo.",
      talla: "Falta talla.",
    });
    expect(revisarAtributos(ROPA, { genero: ["mujer"], tipo: ["carteras"] }).errores).toEqual({});
  });

  it("guarda solo lo que existe, en orden y sin repetir", () => {
    const { valores } = revisarAtributos(ROPA, {
      talla: ["m", "36", "inventada"],
      genero: ["nina", "mujer", "mujer"],
      tipo: ["polos", "botas"],
      color: ["rojo"],
    });
    expect(valores).toEqual({ genero: ["mujer", "nina"], tipo: ["polos"], talla: ["m"] });
  });

  it("reconoce la marca como se escriba y acepta las que no conoce", () => {
    const guardar = (texto: string) => revisarAtributos([marca], { marca: [texto] });
    expect(guardar("  LEVI’S ").valores).toEqual({ marca: ["levis"] });
    expect(guardar(" Mi   marca ").valores).toEqual({ marca: ["Mi marca"] });
    expect(guardar("   ")).toEqual({ valores: {}, errores: {} });
    expect(guardar("x".repeat(31)).errores).toEqual({ marca: "Usa 30 letras como máximo." });
  });

  it("al editar, la marca vuelve a leerse como se escribe", () => {
    const guardados = { genero: ["mujer"], marca: ["levis"] };
    expect(paraEditar(ROPA, guardados)).toEqual({ genero: ["mujer"], marca: ["Levi's"] });
    expect(paraEditar(ROPA, { marca: ["Mi marca"] })).toEqual({ marca: ["Mi marca"] });
  });

  it("si quitó la marca, al editar el título no se la vuelve a poner", () => {
    const iniciales = paraEditar(ROPA, { genero: ["mujer"], tipo: ["polos"], talla: ["m"] });
    const { valores } = revisarAtributos(
      ROPA,
      completarAtributos(ROPA, iniciales, "Polo estilo Levi's"),
    );
    expect(valores).toEqual({ genero: ["mujer"], tipo: ["polos"], talla: ["m"] });
  });
});

describe("filtros", () => {
  it("ignora lo que no existe o no va junto", () => {
    expect(
      soloValidos(ROPA, { talla: ["36", "m"], tipo: ["polos"], marca: ["nike", "<script>"] }),
    ).toEqual({ tipo: ["polos"], talla: ["m"], marca: ["nike"] });
  });

  it("ofrece lo que hay a la venta y lo que ya está elegido", () => {
    const ofrecidas = soloConVenta(ROPA, { talla: ["36"], genero: ["mujer"] }, { talla: ["m"] });
    expect(ofrecidas.map(({ id, opciones }) => [id, opciones.map((o) => o.id)])).toEqual([
      ["genero", ["mujer"]],
      ["talla", ["m", "36"]],
    ]);
    expect(soloConVenta(ROPA)).toEqual([]);
  });
});

describe("cómo se lee", () => {
  const elegidos = { genero: ["mujer", "nina"], tipo: ["polos"], talla: ["m"], marca: ["Mi marca"] };

  it("en la página del producto, la talla va primero", () => {
    expect(describirDatos(ROPA, elegidos)).toEqual([
      { nombre: "talla", valor: "M" },
      { nombre: "genero", valor: "Mujer, Niña" },
      { nombre: "tipo", valor: "Polos y tops" },
      { nombre: "marca", valor: "Mi marca" },
    ]);
    expect(datosDeTarjeta(ROPA, elegidos)).toEqual(["Talla M"]);
  });

  it("si una opción ya no existe, no se muestra", () => {
    expect(describirDatos(ROPA, { talla: ["xg"] })).toEqual([]);
    expect(datosDeTarjeta(ROPA, { talla: ["xg"] })).toEqual([]);
  });

  it.each<[string, Elegidos]>([
    ["Ropa y moda", {}],
    ["Polos y tops", { tipo: ["polos"] }],
    ["Botas Nike para mujer talla 36", { genero: ["mujer"], tipo: ["botas"], talla: ["36"], marca: ["nike"] }],
    ["Ropa y moda talla M", { genero: ["mujer", "nina"], tipo: ["polos", "botas"], talla: ["m"] }],
  ])("«%s»", (titulo, filtros) => {
    const categoria = { nombre: "Ropa y moda", atributos: ROPA } as Categoria;
    expect(describirCategoria(categoria, filtros)).toBe(titulo);
  });
});

describe("palabras de un título", () => {
  const primera = (titulo: string, frases: string[]) =>
    primeraEn(titulo, frases, (frase) => [frase])?.cosa;

  it("gana la que está primero y, en el mismo lugar, la frase más larga", () => {
    expect(primera("Falda y polo", ["polo", "falda"])).toBe("falda");
    expect(primera("Traje de baño azul", ["traje", "traje de bano"])).toBe("traje de bano");
  });

  it.each([
    ["PANTALONES", "pantalon"],
    ["aretes", "arete"],
    ["Jeans", "jean"],
    ["Señora", "senora"],
    ["Levi’s", "levis"],
  ])("«%s» es «%s»", (titulo, palabra) => expect(primera(titulo, [palabra])).toBe(palabra));

  it("no confunde una palabra con otra que empieza igual", () => {
    expect(primera("Botella de vidrio", ["bota"])).toBeUndefined();
    expect(primera("", ["bota"])).toBeUndefined();
  });
});
