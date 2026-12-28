import { describe, expect, it } from "vitest";

import { buscarHueco, unirMensajes } from "@/lib/chat/mensajes";
import { PREGUNTAS, respuestasRapidas, YA_SE_VENDIO } from "@/lib/chat/respuestas";
import { buscarAlerta, esDeAqui, partirEnTrozos } from "@/lib/chat/seguridad";

const SITIO = "https://perubaba.pe";

describe("reconocer un teléfono o un correo", () => {
  it.each([
    "Escríbeme al 987654321",
    "mi número es 987 654 321",
    "987-654-321",
    "987.654.321",
    "9 8 7 6 5 4 3 2 1",
    "987 - 654 - 321",
    "+51 987 654 321",
    "+51987654321",
    "51987654321",
    "(+51) 987654321",
    "wasap:987654321, gracias",
    "nueve ocho siete seis cinco cuatro tres dos uno",
    "Nueve 87 seis cinco4 321",
    "Llama al (01) 234-5678",
    "01 2345678",
    "+58 412 1234567",
    "+1 305 555 1234",
    "te doy mi correo: ana@example.com",
  ])("«%s»", (texto) => expect(buscarAlerta(texto, SITIO)).toBe("contacto"));

  it.each([
    "¿Sigue disponible?",
    "Te doy 950 soles",
    "S/ 1,500 o S/ 1.350,00",
    "Mide 90 x 60 x 120 cm",
    "Tallas 38, 39, 40 y 41",
    "Nos vemos el 27/12/2026 a las 9:30 a. m.",
    "Av. Arequipa 1234, piso 9, oficina 901",
    "Mi DNI es 98765432",
    "Serie 987654321098765",
    "a las nueve o a las diez",
    "Tengo 9 polos y 12 pantalones",
    "@ana, ¿lo tienes en azul?",
  ])("«%s» no lo es", (texto) => expect(buscarAlerta(texto, SITIO)).toBeNull());
});

describe("reconocer un enlace", () => {
  it.each([
    ["Paga aquí: https://pagos.example/abc?x=1", "https://pagos.example/abc?x=1"],
    ["entra a www.courier.example.", "https://www.courier.example/"],
    ["bit.ly/3abcd", "https://bit.ly/3abcd"],
    ["Háblame por wa.me/51987654321", "https://wa.me/51987654321"],
    ["(mira ejemplo.com.pe)", "https://ejemplo.com.pe/"],
    ["HTTP://EJEMPLO.COM", "http://ejemplo.com/"],
  ])("«%s»", (texto, enlace) => {
    expect(buscarAlerta(texto, SITIO)).toBe("enlace");
    expect(partirEnTrozos(texto).find((trozo) => trozo.enlace)?.enlace?.href).toBe(enlace);
  });

  it.each([
    "Hola.me interesa",
    "Buenas.es para mi hija",
    "Está a 1.5 km",
    "Sí...claro",
    "a. m. o p. m.",
    "Es S/.50 y/o cambio",
    "ana@gmail",
  ])("«%s» no lo es", (texto) => {
    expect(partirEnTrozos(texto)).toEqual([{ texto }]);
    expect(buscarAlerta(texto, SITIO)).toBeNull();
  });

  it("los de esta misma web no llevan aviso", () => {
    const texto = "Mira también https://perubaba.pe/p/lampara-7f3k9m2q";
    expect(buscarAlerta(texto, SITIO)).toBeNull();
    const [, { enlace }] = partirEnTrozos(texto);
    expect(esDeAqui(enlace!, SITIO)).toBe(true);
  });

  it.each(["https://perubaba.pe.pagos.com/a", "https://perubaba.pe@pagos.com/a", "http://perubaba.pe/a"])(
    "«%s» no engaña a la app haciéndose pasar por ella",
    (texto) => expect(buscarAlerta(texto, SITIO)).toBe("enlace"),
  );

  it("parte el mensaje sin perder ni una letra", () => {
    const texto = "Mira www.uno.com, y bit.ly/dos!\nGracias";
    const trozos = partirEnTrozos(texto);
    expect(trozos.map((trozo) => trozo.texto).join("")).toBe(texto);
    expect(trozos.map((trozo) => trozo.texto)).toEqual([
      "Mira ", "www.uno.com", ", y ", "bit.ly/dos", "!\nGracias",
    ]);
  });
});

describe("lo que falta cuando se corta la conexión", () => {
  const mensajes = (...numeros: number[]) =>
    numeros.map((numero) => ({ id: `${numero}`, numero, mio: false, texto: "", enviado: "" }));

  it.each([
    [[1, 2, 3], 3, null],
    [[1, 2, 3], 5, 3],
    [[1, 2, 5], 5, 2],
    [[31, 32], 32, null],
    [[31, 32], 33, 32],
  ])("tengo %j de %i: falta después del %s", (tengo, total, esperado) =>
    expect(buscarHueco(mensajes(...tengo), total)).toBe(esperado),
  );

  it("junta lo que llega dos veces o en desorden", () => {
    const juntos = unirMensajes(mensajes(1, 2, 4), mensajes(3, 4));
    expect(juntos.map(({ numero }) => numero)).toEqual([1, 2, 3, 4]);
  });
});

describe("respuestas de un toque", () => {
  const mio = (texto: string) => ({ mio: true, texto });
  const suyo = (texto: string) => ({ mio: false, texto });

  it("quien compra no vuelve a ver lo que ya preguntó", () => {
    const de = (...mensajes: ReturnType<typeof mio>[]) =>
      respuestasRapidas({ soyVendedor: false, situacion: "activa", mensajes });
    expect(de()).toEqual(PREGUNTAS);
    expect(de(mio(PREGUNTAS[0]), suyo("Sí, sigue disponible"))).toEqual(PREGUNTAS.slice(1));
    // Que la otra persona escriba lo mismo no cuenta.
    expect(de(suyo(PREGUNTAS[1]))).toEqual(PREGUNTAS);
  });

  it("quien vende las ve cuando le toca contestar", () => {
    const de = (...mensajes: ReturnType<typeof mio>[]) =>
      respuestasRapidas({ soyVendedor: true, situacion: "activa", mensajes });
    expect(de(suyo("¿Sigue disponible?"))).toEqual(["Sí, sigue disponible", YA_SE_VENDIO]);
    expect(de(suyo("Hola"), mio("Hola"))).toEqual([]);
    expect(de(mio("Sí, sigue disponible"), suyo("¿Nos vemos hoy?"))).toEqual([YA_SE_VENDIO]);
  });

  it.each(["vendida", null] as const)("si la publicación quedó %s, no ofrece lo que ya no va", (situacion) => {
    const mensajes = [suyo("Hola")];
    expect(respuestasRapidas({ soyVendedor: false, situacion, mensajes })).toEqual([]);
    expect(respuestasRapidas({ soyVendedor: true, situacion, mensajes })).toEqual([YA_SE_VENDIO]);
  });
});
