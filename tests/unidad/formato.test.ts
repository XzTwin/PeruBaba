import { describe, expect, it } from "vitest";

import {
  describirResenas,
  describirRespuesta,
  formatearMes,
  formatearPrecio,
  iniciales,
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
