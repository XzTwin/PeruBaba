import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Las pruebas compilan aparte para no pisar la compilación normal.
  distDir: process.env.CARPETA_NEXT ?? ".next",
  poweredByHeader: false,
  // Tapaba la barra de abajo en el celular. Los errores se siguen mostrando.
  devIndicators: false,
  // El reloj de los correos llama a cada rato: en la demo llenaría la ventana.
  logging: { incomingRequests: { ignore: [/^\/api\/avisos/] } },
  experimental: {
    // Detecta cuando se corta internet, avisa y reintenta al volver.
    useOffline: true,
    optimizePackageImports: ["@phosphor-icons/react/dist/ssr"],
  },
  async headers() {
    return [
      {
        source: "/:ruta*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Nadie puede mostrar la app dentro de otra web para engañar a alguien.
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
          },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
