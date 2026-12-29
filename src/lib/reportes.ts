export type TipoReporte = "publicacion" | "persona" | "chat" | "resena";
export type MotivoReporte = "estafa" | "prohibido" | "falso" | "maltrato" | "suplanta" | "otro";

/** Los mismos motivos, para quien revisa. */
export const MOTIVOS_EN_CORTO: Record<MotivoReporte, string> = {
  estafa: "Estafa",
  prohibido: "Algo prohibido",
  falso: "Datos falsos",
  maltrato: "Insultos o acoso",
  suplanta: "Se hace pasar por otra persona",
  otro: "Otra cosa",
};

export type Medida = "ninguna" | "retirar" | "suspender";

/** Lo que se puede elegir al reportar cada cosa, con las palabras de quien reporta. */
export const MOTIVOS_DE_REPORTE: Record<TipoReporte, [MotivoReporte, string][]> = {
  publicacion: [
    ["estafa", "Parece una estafa"],
    ["prohibido", "Es algo prohibido"],
    ["falso", "Las fotos o los datos son falsos"],
    ["otro", "Otra cosa"],
  ],
  persona: [
    ["estafa", "Estafa o intenta estafar"],
    ["maltrato", "Insulta, amenaza o acosa"],
    ["suplanta", "Se hace pasar por otra persona"],
    ["otro", "Otra cosa"],
  ],
  chat: [
    ["estafa", "Me quiere estafar"],
    ["maltrato", "Me insulta, amenaza o acosa"],
    ["prohibido", "Me ofrece algo prohibido"],
    ["otro", "Otra cosa"],
  ],
  resena: [
    ["falso", "Lo que dice es falso"],
    ["maltrato", "Tiene insultos o amenazas"],
    ["otro", "Otra cosa"],
  ],
};
