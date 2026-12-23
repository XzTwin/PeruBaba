import { describe, expect, it } from "vitest";

import { mensajeDeEntrada } from "@/lib/errores-entrada";
import { esNavegadorIntegrado } from "@/lib/navegador-integrado";

describe("mensajeDeEntrada", () => {
  it("explica los errores conocidos", () => {
    expect(mensajeDeEntrada({ code: "otp_expired", status: 403 })).toMatch(/no es correcto o ya venció/);
    expect(mensajeDeEntrada({ code: "over_email_send_rate_limit", status: 429 })).toMatch(/un minuto/);
  });

  it("reconoce la falta de internet", () => {
    expect(mensajeDeEntrada({ name: "AuthRetryableFetchError", status: 0 })).toMatch(/internet/);
  });

  it("nunca muestra un mensaje técnico", () => {
    expect(mensajeDeEntrada({ code: "algo_nuevo", status: 500 })).toMatch(/Algo falló de nuestro lado/);
  });
});

describe("esNavegadorIntegrado", () => {
  const ANDROID = "Mozilla/5.0 (Linux; Android 13; SM-A145M) AppleWebKit/537.36 (KHTML, like Gecko)";

  it.each([
    ["Facebook", `${ANDROID} Version/4.0 Chrome/140.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0;]`],
    ["Instagram", `${ANDROID} Version/4.0 Chrome/140.0 Mobile Safari/537.36 Instagram 350.0 Android`],
    ["TikTok", `${ANDROID} Version/4.0 Chrome/140.0 Mobile Safari/537.36 musical_ly_2023 BytedanceWebview`],
    ["otra app", "Mozilla/5.0 (Linux; Android 13; SM-A145M; wv) AppleWebKit/537.36 Chrome/140.0"],
  ])("detecta %s", (_, ua) => expect(esNavegadorIntegrado(ua)).toBe(true));

  it.each([
    ["Chrome en Android", `${ANDROID} Chrome/140.0.0.0 Mobile Safari/537.36`],
    ["Edge en Windows", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36 Edg/140.0"],
  ])("deja pasar %s", (_, ua) => expect(esNavegadorIntegrado(ua)).toBe(false));
});
