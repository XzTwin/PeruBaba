/** Cómo está el producto. Los `id` son los mismos que en la base. */
export const ESTADOS = [
  { id: "nuevo", nombre: "Nuevo", frase: "Sin usar. Con etiqueta o en su caja." },
  { id: "como-nuevo", nombre: "Como nuevo", frase: "Se usó muy poco y no se nota." },
  { id: "buen-estado", nombre: "Buen estado", frase: "Tiene uso, pero funciona bien y está cuidado." },
  { id: "con-detalles", nombre: "Con detalles", frase: "Tiene una marca o una falla." },
] as const;

export type Estado = (typeof ESTADOS)[number]["id"];

export const IDS_ESTADO = ESTADOS.map(({ id }) => id) as [Estado, ...Estado[]];

export const buscarEstado = (id: string) => ESTADOS.find((estado) => estado.id === id)!;

/** Si está a la venta. No confundir con el estado del producto. */
export const SITUACIONES = ["activa", "pausada", "vendida"] as const;
export type Situacion = (typeof SITUACIONES)[number];
