import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { expect, it } from "vitest";

import { MARCA } from "@/lib/marca";

it("el nombre provisional está escrito en un solo archivo", () => {
  const conNombre = readdirSync("src", { recursive: true, withFileTypes: true })
    .filter((archivo) => archivo.isFile() && /\.(tsx?|css|svg|txt)$/.test(archivo.name))
    .map((archivo) => path.join(archivo.parentPath, archivo.name).replaceAll("\\", "/"))
    .filter((archivo) => readFileSync(archivo, "utf8").includes(MARCA.nombre));

  expect(conNombre).toEqual(["src/lib/marca.ts"]);
});
