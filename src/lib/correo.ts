const DOMINIOS_COMUNES = [
  "gmail.com",
  "hotmail.com",
  "outlook.com",
  "yahoo.com",
  "icloud.com",
  "outlook.es",
  "hotmail.es",
  "yahoo.es",
];

/** Cuántas letras hay que cambiar, agregar, quitar o intercambiar. */
function distancia(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + costo);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/**
 * Propone la corrección de un correo mal escrito ("ana@gmial.com"). Un error
 * ahí significa que el código nunca llega y la persona no sabe por qué.
 */
export function sugerirCorreo(correo: string): string | null {
  const [usuario, dominio, ...resto] = correo.trim().toLowerCase().split("@");
  if (!usuario || !dominio || resto.length || DOMINIOS_COMUNES.includes(dominio)) return null;

  const cercano = DOMINIOS_COMUNES.map((d) => ({ d, n: distancia(dominio, d) })).sort(
    (x, y) => x.n - y.n,
  )[0];
  return cercano.n <= 2 ? `${usuario}@${cercano.d}` : null;
}
