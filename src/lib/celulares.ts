import { enPalabras } from "./palabras";

/** Trámite oficial: dice si un celular figura como robado o perdido. */
export const CHECA_TU_IMEI = "https://www.gob.pe/1170";

// Lo que se vende va primero: "Funda para iPhone" es una funda.
const CELULAR =
  /^(?:\w+ )?(?:celular|smartphone|iphone|redmi (?:note|a?\d)|galaxy [asz]\d|moto [eg]\d)/;
const ACCESORIO =
  /^(?:accesorio|audifono|bateria|cable|carcasa|cargador|case|estuche|funda|mica|pantalla|protector|repuesto|soporte)/;

/** "Celular Samsung" o "iPhone 12", pero no "Funda para iPhone". Ante la duda, no. */
export function esCelular(titulo: string) {
  const texto = enPalabras(titulo).join(" ");
  return CELULAR.test(texto) && !ACCESORIO.test(texto);
}
