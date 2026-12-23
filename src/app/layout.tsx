import type { Metadata, Viewport } from "next";

import { AvisoAlLlegar } from "@/components/aviso-al-llegar";
import { AvisoSinInternet } from "@/components/aviso-sin-internet";
import { Toaster } from "@/components/ui/sonner";
import { MARCA, URL_SITIO } from "@/lib/marca";

import { fuentes } from "./fuentes";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(URL_SITIO),
  title: { default: `${MARCA.nombre} · ${MARCA.lema}`, template: `%s · ${MARCA.nombre}` },
  description: MARCA.descripcion,
  applicationName: MARCA.nombre,
  openGraph: { siteName: MARCA.nombre, locale: "es_PE", type: "website" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "only light",
  viewportFit: "cover",
};

export default function DisenoRaiz({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-PE" className={fuentes}>
      <body>
        <AvisoSinInternet />
        {children}
        <Toaster />
        <AvisoAlLlegar />
      </body>
    </html>
  );
}
