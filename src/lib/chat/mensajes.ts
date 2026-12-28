export type Mensaje = { id: string; numero: number; mio: boolean; texto: string; enviado: string };

/** Junta los que ya estaban con los que llegan, sin repetir y en orden. */
export function unirMensajes(unos: Mensaje[], otros: Mensaje[]) {
  const porNumero = new Map([...unos, ...otros].map((mensaje) => [mensaje.numero, mensaje]));
  return [...porNumero.values()].sort((a, b) => a.numero - b.numero);
}

/**
 * El número después del cual falta un mensaje, si la conversación ya va por `total`. Null si
 * están todos. Los más viejos que el primero no cuentan: se piden aparte.
 */
export function buscarHueco(mensajes: Mensaje[], total: number) {
  const antesDelHueco = mensajes.find(
    ({ numero }, i) => numero < total && mensajes[i + 1]?.numero !== numero + 1,
  );
  return antesDelHueco?.numero ?? null;
}
