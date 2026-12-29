/** Por qué un DNI no pasa: lo que marca quien revisa y lo que lee la persona. */
export const RECHAZOS = {
  ilegible: {
    marca: "No se lee bien",
    explica: "La foto no se lee bien. Toma otra de cerca, con luz y sin reflejos.",
  },
  "no-es-dni": {
    marca: "No es el frente de un DNI",
    explica: "En la foto no se ve el frente de un DNI. Toma otra donde se vea completo.",
  },
  "otro-nombre": {
    marca: "El nombre no coincide",
    explica: "El nombre de tu cuenta no coincide con el de tu DNI. Corrígelo y vuelve a intentar.",
  },
  vencido: {
    marca: "Está vencido",
    explica: "Tu DNI está vencido. Vuelve a intentar cuando tengas el nuevo.",
  },
  menor: {
    marca: "Tiene menos de 18 años",
    explica: "Para tener el sello hay que ser mayor de 18 años.",
  },
  repetido: {
    marca: "Ese DNI ya verificó otra cuenta",
    explica: "Ese DNI ya se usó en otra cuenta.",
  },
} as const;

export type Rechazo = keyof typeof RECHAZOS;
export const esRechazo = (valor: string): valor is Rechazo => valor in RECHAZOS;
