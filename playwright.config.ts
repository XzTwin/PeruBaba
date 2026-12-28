import { defineConfig, devices } from "@playwright/test";

import { PUERTO } from "./herramientas/puertos-pruebas.mjs";

// Las computadoras de GitHub son más lentas y a veces se traban.
const EN_GITHUB = Boolean(process.env.CI);

export default defineConfig({
  testDir: "tests/navegador",
  outputDir: "test-results",
  timeout: EN_GITHUB ? 90_000 : 45_000,
  expect: { timeout: EN_GITHUB ? 15_000 : 5_000 },
  retries: EN_GITHUB ? 1 : 0,
  fullyParallel: true,
  workers: EN_GITHUB ? 3 : 6,
  // Con "github", lo que falla se lee en la página de la corrida, sin iniciar sesión.
  reporter: EN_GITHUB ? [["list"], ["github"]] : [["list"]],
  use: {
    baseURL: `http://localhost:${PUERTO}`,
    // Usa el Edge que ya trae Windows: no hay que descargar otro navegador.
    channel: "msedge",
    locale: "es-PE",
    timezoneId: "America/Lima",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "celular",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 375, height: 812 },
        deviceScaleFactor: 2,
        channel: "msedge",
      },
    },
    {
      name: "escritorio",
      use: { viewport: { width: 1280, height: 800 }, channel: "msedge" },
    },
    {
      // Corta la base para todos: corre al final y de a una.
      name: "caida",
      testMatch: "caida.ts",
      fullyParallel: false,
      dependencies: ["celular", "escritorio"],
    },
  ],
  // Con `npm run servidor:pruebas` ya encendido en otra ventana, no compila de nuevo.
  webServer: process.env.SERVIDOR_ENCENDIDO ? undefined : {
    command: "node herramientas/servidor-pruebas.mjs",
    url: `http://localhost:${PUERTO}`,
    timeout: 240_000,
    reuseExistingServer: false,
    stdout: "ignore",
    stderr: "pipe",
  },
});
