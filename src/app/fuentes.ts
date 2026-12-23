import { Atkinson_Hyperlegible_Next, Gabarito } from "next/font/google";

import { cn } from "@/lib/utils";

const titulos = Gabarito({ subsets: ["latin"], variable: "--fuente-titulos" });
const texto = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  variable: "--fuente-texto",
  adjustFontFallback: false,
});

/** Va en `<html>`: deja las dos letras de la marca listas para los estilos. */
export const fuentes = cn(titulos.variable, texto.variable);
