import { describe, expect, it } from "vitest";

import {
  describirResenas,
  describirRespuesta,
  diasHasta,
  formatearCuando,
  formatearDia,
  formatearFecha,
  formatearHace,
  formatearHora,
  formatearMes,
  formatearPrecio,
  iniciales,
  leerPrecio,
  nacidoAntesDe,
} from "@/lib/formato";

describe("formatearPrecio", () => {
  it.each([
    [6500, "S/ 65"],
    [6550, "S/ 65.50"],
    [125000, "S/ 1,250"],
    [0, "S/ 0"],
  ])("%i céntimos → %s", (centimos, texto) => {
    expect(formatearPrecio(centimos).replace("\u00a0", " ")).toBe(texto);
  });

  it("no deja que el símbolo quede solo al final de una línea", () => {
    expect(formatearPrecio(6500)).toContain("\u00a0");
  });
});

describe("leerPrecio", () => {
  it.each([
    ["65", 6500],
    ["S/ 65", 6500],
    ["s/.65", 6500],
    ["65 soles", 6500],
    ["1500", 150000],
    ["1,500", 150000],
    ["1.500", 150000],
    ["1 500", 150000],
    ["19,500.50", 1950050],
    ["25.5", 2550],
    ["25,50", 2550],
    ["0", 0],
  ])("«%s» → %i céntimos", (texto, centimos) => expect(leerPrecio(texto)).toBe(centimos));

  it.each(["", "gratis", "a tratar", "-5", "10-20", "1.5.0", "12,34,567", "$ 20"])(
    "no adivina con «%s»",
    (texto) => expect(leerPrecio(texto)).toBeNull(),
  );
});

describe("la hora de un mensaje", () => {
  const ahora = new Date("2026-12-27T15:00:00-05:00");
  const sinEspacioDuro = (texto: string) => texto.replace("\u00a0", " ");

  it.each([
    ["2026-12-27T10:42:00-05:00", "10:42 a. m."],
    ["2026-12-27T00:05:00-05:00", "12:05 a. m."],
    ["2026-12-27T12:00:00-05:00", "12:00 p. m."],
    ["2026-12-27T23:59:00-05:00", "11:59 p. m."],
    ["2026-12-27T03:00:00+00:00", "10:00 p. m."],
  ])("%s → %s", (fecha, texto) => expect(sinEspacioDuro(formatearHora(fecha))).toBe(texto));

  it.each([
    ["2026-12-27T00:01:00-05:00", "Hoy", "12:01 a. m."],
    ["2026-12-26T23:59:00-05:00", "Ayer", "ayer"],
    ["2026-12-21T09:00:00-05:00", "Lunes 21 de diciembre", "lunes"],
    ["2026-12-20T09:00:00-05:00", "Domingo 20 de diciembre", "20/12/26"],
  ])("%s → en la conversación, %s; en la lista, %s", (fecha, dia, cuando) => {
    expect(formatearDia(fecha, ahora)).toBe(dia);
    expect(sinEspacioDuro(formatearCuando(fecha, ahora))).toBe(cuando);
  });
});

describe("formatearHace", () => {
  const ahora = new Date("2026-12-27T15:00:00-05:00");
  it.each([
    ["2026-12-27T14:59:00-05:00", "hoy"],
    ["2026-12-27T00:01:00-05:00", "hoy"],
    ["2026-12-26T23:59:00-05:00", "ayer"],
    // En UTC ya es 27; en Lima todavía era 26.
    ["2026-12-27T03:00:00+00:00", "ayer"],
    ["2026-12-24T09:00:00-05:00", "hace 3 días"],
    ["2026-12-19T09:00:00-05:00", "hace una semana"],
    ["2026-12-10T09:00:00-05:00", "hace 2 semanas"],
    ["2026-10-02T09:00:00-05:00", "en octubre de 2026"],
    ["2026-12-27T15:00:05-05:00", "hoy"],
  ])("%s → %s", (fecha, esperado) => expect(formatearHace(fecha, ahora)).toBe(esperado));
});

it.each([
  ["Rosa Quispe", "RQ"],
  ["María de la Cruz", "MC"],
  ["José", "J"],
  ["  ángel   ñato ", "ÁÑ"],
  ["", ""],
])("iniciales de «%s» → %s", (nombre, esperado) => expect(iniciales(nombre)).toBe(esperado));

it.each([
  [null, null],
  [5, "Suele responder en minutos"],
  [45, "Suele responder en menos de 1 hora"],
  [70, "Suele responder en unas 2 horas"],
  [180, "Suele responder en unas 3 horas"],
  [1500, "Suele responder en un día"],
  [9000, "Suele responder en varios días"],
])("respuesta en %s minutos", (minutos, esperado) =>
  expect(describirRespuesta(minutos)).toBe(esperado),
);

it("en el chat, el tiempo de respuesta va más corto", () => {
  expect(describirRespuesta(45, true)).toBe("Responde en menos de 1 hora");
});

it("escribe el mes según la hora de Lima", () => {
  // En UTC ya es 1 de enero; en Lima todavía es 31 de diciembre.
  expect(formatearMes("2027-01-01T03:00:00+00:00")).toBe("diciembre de 2026");
});

it("un día sin hora es ese día en Lima", () => {
  expect(formatearFecha("2027-01-19")).toBe("19 de enero de 2027");
  expect(formatearFecha("2027-01-01T03:00:00+00:00")).toBe("31 de diciembre de 2026");
});

it("cuenta los días que faltan según la hora de Lima", () => {
  const noche = new Date("2026-12-28T23:30:00-05:00");
  expect(diasHasta("2027-01-01", noche)).toBe(4);
  expect(diasHasta("2026-12-28", noche)).toBe(0);
  expect(diasHasta("2026-12-27", noche)).toBe(-1);
});

it("dice hasta cuándo pudo nacer quien ya cumplió 18", () => {
  expect(nacidoAntesDe(18, new Date("2026-12-28T23:30:00-05:00"))).toBe("28 de diciembre de 2008");
});

it("distingue una reseña de varias", () => {
  expect(describirResenas(5, 1)).toBe("5.0 de 5, 1 reseña");
  expect(describirResenas(4.8, 23)).toBe("4.8 de 5, 23 reseñas");
});
