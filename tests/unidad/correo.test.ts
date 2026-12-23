import { describe, expect, it } from "vitest";

import { sugerirCorreo } from "@/lib/correo";

describe("sugerirCorreo", () => {
  it.each([
    ["ana@gmial.com", "ana@gmail.com"],
    ["ana@gmail.con", "ana@gmail.com"],
    ["ana@gmail.co", "ana@gmail.com"],
    ["ANA@Gmal.com ", "ana@gmail.com"],
    ["ana@hotmal.com", "ana@hotmail.com"],
    ["ana@outlok.com", "ana@outlook.com"],
    ["ana@yaho.com", "ana@yahoo.com"],
  ])("%s → %s", (escrito, esperado) => expect(sugerirCorreo(escrito)).toBe(esperado));

  it.each(["ana@gmail.com", "ana@hotmail.es", "ana@pucp.edu.pe", "ana@empresa.pe", "ana", "@", ""])(
    "no molesta con %s",
    (escrito) => expect(sugerirCorreo(escrito)).toBeNull(),
  );
});
