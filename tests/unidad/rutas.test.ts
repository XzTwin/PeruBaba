import { describe, expect, it } from "vitest";

import {
  leerCodigo,
  leerMotivo,
  rutaBienvenida,
  rutaEntrar,
  rutaInterna,
  rutaPublicacion,
} from "@/lib/rutas";

describe("rutaInterna", () => {
  it.each(["/", "/vender", "/buscar?precio=50&distrito=lince#lista", "/u/rosaq234"])(
    "deja pasar %s",
    (ruta) => expect(rutaInterna(ruta)).toBe(ruta),
  );

  it.each([
    ["otra web", "https://otra-web.com"],
    ["otra web sin protocolo", "//otra-web.com"],
    ["barra invertida", "/\\otra-web.com"],
    ["doble barra escondida", "/.//otra-web.com"],
    ["salto de línea escondido", "/\n/otra-web.com"],
    ["código", "javascript:alert(1)"],
    ["ruta sin barra", "vender"],
    ["vacío", ""],
    ["nada", undefined],
    ["repetido", ["/vender", "/buscar"]],
  ])("rechaza %s", (_, valor) => expect(rutaInterna(valor)).toBe("/"));

  it.each(["/entrar", "/entrar?volver=/x", "/bienvenida", "/auth/callback?code=1"])(
    "no vuelve a una pantalla de entrada: %s",
    (ruta) => expect(rutaInterna(ruta)).toBe("/"),
  );

  it("no confunde rutas que solo empiezan parecido", () => {
    expect(rutaInterna("/entrarcomo")).toBe("/entrarcomo");
  });
});

describe("rutas de entrada", () => {
  it("lleva a dónde volver y el motivo", () => {
    expect(rutaEntrar()).toBe("/entrar");
    expect(rutaEntrar({ volver: "/vender?a=1&b=2", motivo: "vender" })).toBe(
      "/entrar?volver=%2Fvender%3Fa%3D1%26b%3D2&motivo=vender",
    );
    expect(rutaBienvenida("/")).toBe("/bienvenida");
    expect(rutaBienvenida("/vender")).toBe("/bienvenida?volver=%2Fvender");
  });

  it("ignora motivos inventados", () => {
    expect(leerMotivo("vender")).toBe("vender");
    expect(leerMotivo("<script>")).toBeUndefined();
  });
});

describe("enlace de una publicación", () => {
  it.each([
    ["Lámpara de mesa azul", "/p/lampara-de-mesa-azul-7f3k9m2q"],
    ["  ¡Ñandú! 100% nuevo  ", "/p/nandu-100-nuevo-7f3k9m2q"],
    ["Jean Levi's, talla 32", "/p/jean-levis-talla-32-7f3k9m2q"],
    ["🔥🔥🔥", "/p/7f3k9m2q"],
  ])("«%s» → %s, y el código se recupera", (titulo, ruta) => {
    expect(rutaPublicacion({ codigo: "7f3k9m2q", titulo })).toBe(ruta);
    expect(leerCodigo(ruta.slice(3))).toBe("7f3k9m2q");
  });

  it("no se alarga sin límite", () => {
    const ruta = rutaPublicacion({ codigo: "7f3k9m2q", titulo: "muy largo ".repeat(7) });
    expect(ruta.length).toBeLessThan(65);
    expect(leerCodigo(ruta.slice(3))).toBe("7f3k9m2q");
  });

  it.each(["", "lampara", "lampara-7f3k9m2", "lampara-7f3k9m2o", "lampara7f3k9m2q", "x-7f3k9m2q'--"])(
    "«%s» no puede existir",
    (enlace) => expect(leerCodigo(enlace)).toBeNull(),
  );
});
