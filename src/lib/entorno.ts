function obligatoria(nombre: string, valor: string | undefined) {
  if (!valor) {
    throw new Error(
      `Falta ${nombre}. Copia .env.example como .env.local y sigue docs/guia-supabase.md, ` +
        `o prueba la app sin cuentas con "npm run demo".`,
    );
  }
  return valor;
}

export const SUPABASE_URL = obligatoria(
  "NEXT_PUBLIC_SUPABASE_URL",
  process.env.NEXT_PUBLIC_SUPABASE_URL,
);

export const SUPABASE_CLAVE_PUBLICA = obligatoria(
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

/** Buzón de prueba de `npm run demo`. En la nube no existe. */
export const BUZON_DEMO = process.env.NEXT_PUBLIC_BUZON_DEMO;
