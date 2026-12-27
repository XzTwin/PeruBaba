import { describe, expect, it } from "vitest";

import {
  describirResenas,
  describirRespuesta,
  formatearHace,
  formatearMes,
  formatearPrecio,
  iniciales,
  leerPrecio,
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
  [9000, "Suele tardar varios días en responder"],
])("respuesta en %s minutos", (minutos, esperado) =>
  expect(describirRespuesta(minutos)).toBe(esperado),
);

it("escribe el mes según la hora de Lima", () => {
  // En UTC ya es 1 de enero; en Lima todavía es 31 de diciembre.
  expect(formatearMes("2027-01-01T03:00:00+00:00")).toBe("diciembre de 2026");
});

it("distingue una reseña de varias", () => {
  expect(describirResenas(5, 1)).toBe("5.0 de 5, 1 reseña");
  expect(describirResenas(4.8, 23)).toBe("4.8 de 5, 23 reseñas");
});
