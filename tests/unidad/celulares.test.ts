import { expect, it } from "vitest";

import { esCelular } from "@/lib/celulares";

it.each([
  "Celular de 128 GB en su caja",
  "iPhone 11 de 64 GB",
  "Apple iPhone 13",
  "Samsung Galaxy A54",
  "Galaxy S21 Ultra",
  "Xiaomi Redmi Note 12",
  "Motorola Moto G54",
  "SMARTPHONE Honor X8",
])("es un celular: %s", (titulo) => expect(esCelular(titulo)).toBe(true));

it.each([
  "Funda para iPhone 12",
  "Funda iPhone 12",
  "Cargador celular tipo C",
  "Audífonos iPhone originales",
  "Mica de celular",
  "Samsung Galaxy Tab A8",
  "Samsung Galaxy Buds",
  "Televisor Samsung de 43 pulgadas",
  "Moto Honda 125",
  "Casaca de jean",
])("no lo es: %s", (titulo) => expect(esCelular(titulo)).toBe(false));
