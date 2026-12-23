import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/{unidad,base}/**/*.test.ts"],
    // La base de prueba tarda un par de segundos en encender.
    hookTimeout: 60_000,
    testTimeout: 20_000,
  },
});
