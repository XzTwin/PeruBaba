import { createPublicKey, verify } from "node:crypto";

import { describe, expect, it } from "vitest";

import { redactarNota } from "@/lib/avisos/plantilla";
import { redactarCorreo } from "@/lib/avisos/redactar-correo";
import { cifrar, esServicioDeAvisos, firmar } from "@/lib/avisos/web-push";

import { crearClavesDeAvisos } from "../../herramientas/claves.mjs";

describe("las notas de la app", () => {
  const nota = redactarNota(
    {
      asunto: "Retiramos «Olla\n<b>»",
      parrafos: ["Motivo: vende <script>copias</script>", "Dos\nlíneas"],
      recuadros: [{ titulo: "Tu hoja", datos: [["Detalle", "A & B"]] }],
      boton: { texto: "Ver mi cuenta", ruta: "/perfil" },
    },
    "https://perubaba.example",
  );

  it("lo que escribió alguien no se vuelve parte del correo", () => {
    expect(nota.asunto).toBe("Retiramos «Olla <b>»");
    expect(nota.html).not.toContain("<script>");
    expect(nota.html).toContain("Dos<br>líneas");
    expect(nota.html).toContain("A &#38; B");
  });

  it("el botón lleva a la app, también en el texto simple", () => {
    expect(nota.html).toContain('href="https://perubaba.example/perfil"');
    expect(nota.texto).toContain("Ver mi cuenta: https://perubaba.example/perfil");
    expect(nota.texto).toContain("Nunca te vamos a pedir códigos");
  });
});

describe("avisos al celular", () => {
  it("cifra igual que el ejemplo oficial (RFC 8291, sección 5)", () => {
    const cifrado = cifrar(
      "When I grow up, I want to be a watermelon",
      {
        clave: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
        secreto: "BTBZMqHH6r4Tts7J_aSIgg",
      },
      {
        sal: Buffer.from("DGv6ra1nlYgDCS1FRnbzlw", "base64url"),
        privada: Buffer.from("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw", "base64url"),
      },
    );
    expect(cifrado.toString("base64url")).toBe(
      "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
    );
  });

  it("firma con la clave privada, para ese servicio y por menos de un día", () => {
    const { AVISOS_CLAVE_PUBLICA: publica, AVISOS_CLAVE_PRIVADA: privada } = crearClavesDeAvisos();
    const firma = firmar("https://fcm.googleapis.com/fcm/send/abc", { publica, privada }, "https://perubaba.pe");
    const [, encabezado, datos, sello, clave] = /^vapid t=(.+)\.(.+)\.(.+), k=(.+)$/.exec(firma)!;
    expect(clave).toBe(publica);

    const punto = Buffer.from(publica, "base64url");
    const key = createPublicKey({
      format: "jwk",
      key: {
        kty: "EC",
        crv: "P-256",
        x: punto.subarray(1, 33).toString("base64url"),
        y: punto.subarray(33).toString("base64url"),
      },
    });
    const contenido = Buffer.from(`${encabezado}.${datos}`);
    const valida = verify("sha256", contenido, { key, dsaEncoding: "ieee-p1363" }, Buffer.from(sello, "base64url"));
    expect(valida).toBe(true);

    const { aud, exp, sub } = JSON.parse(Buffer.from(datos, "base64url").toString());
    expect([aud, sub]).toEqual(["https://fcm.googleapis.com", "https://perubaba.pe"]);
    expect(exp - Date.now() / 1000).toBeGreaterThan(0);
    expect(exp - Date.now() / 1000).toBeLessThan(24 * 60 * 60);
  });

  it.each([
    ["https://fcm.googleapis.com/fcm/send/abc", true],
    ["https://updates.push.services.mozilla.com/wpush/v2/abc", true],
    ["https://wns2-bl2p.notify.windows.com/w/?token=abc", true],
    ["https://web.push.apple.com/abc", true],
    ["http://fcm.googleapis.com/abc", false],
    ["https://fcm.googleapis.com:8443/abc", false],
    ["https://fcm.googleapis.com.malo.com/abc", false],
    ["https://malogoogleapis.com/abc", false],
    ["https://169.254.169.254/latest/meta-data", false],
    ["https://localhost/abc", false],
  ])("%s, ¿es un servicio de avisos? %s", (endpoint, esperado) =>
    expect(esServicioDeAvisos(endpoint)).toBe(esperado),
  );
});

describe("correo de mensajes sin leer", () => {
  const SITIO = "https://perubaba.pe";
  const pendiente = {
    conversacion: "7f3k9m2q", de: "Luis Huamán", titulo: "Lámpara azul", texto: "¿Sigue disponible?", cuantos: 1,
  };

  it("dice quién escribió, por qué cosa y lleva a la conversación", () => {
    const { asunto, texto, html } = redactarCorreo("Rosa Quispe", [pendiente], SITIO);
    expect(asunto).toBe("Luis Huamán te escribió por «Lámpara azul»");
    for (const version of [texto, html]) {
      expect(version).toContain("Hola, Rosa. Tienes un mensaje sin leer.");
      expect(version).toContain("«¿Sigue disponible?»");
      expect(version).toContain("https://perubaba.pe/mensajes/7f3k9m2q");
      expect(version).toContain("https://perubaba.pe/perfil/avisos");
    }
  });

  it("junta varias conversaciones en un solo correo", () => {
    const { asunto, texto } = redactarCorreo(
      "Rosa",
      [{ ...pendiente, cuantos: 3 }, { ...pendiente, de: "Ana", conversacion: "2abc3def" }],
      SITIO,
    );
    expect(asunto).toBe("Tienes 4 mensajes sin leer");
    expect(texto).toContain("«¿Sigue disponible?»\nY 2 mensajes más.");
    expect(texto).toContain("/mensajes/2abc3def");
  });

  it.each(["Paga aquí: yape-pagos.com/abc", "Escríbeme al 987 654 321"])(
    "no repite «%s»: con nuestro nombre parecería de confianza",
    (texto) => {
      const correo = redactarCorreo("Rosa", [{ ...pendiente, texto }], SITIO);
      for (const version of [correo.texto, correo.html]) {
        expect(version).not.toContain(texto);
        expect(version).toContain("Te envió un contacto o un enlace.");
      }
    },
  );

  it("nadie puede meter código ni partir el asunto", () => {
    const { asunto, html } = redactarCorreo(
      "Rosa",
      [{ ...pendiente, de: "<b>Luis</b>", titulo: 'Lámpara\n"azul"', texto: "<img src=x onerror=alert(1)>" }],
      SITIO,
    );
    expect(asunto).not.toContain("\n");
    expect(html).not.toMatch(/<b>|<img/);
  });

  it("corta un mensaje largo", () => {
    const { texto } = redactarCorreo("Rosa", [{ ...pendiente, texto: "hola ".repeat(200) }], SITIO);
    expect(texto).toContain("hola…»");
    expect(texto.length).toBeLessThan(600);
  });
});
