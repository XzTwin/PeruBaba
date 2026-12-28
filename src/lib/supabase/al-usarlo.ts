/**
 * supabase-js pesa: se descarga recién cuando hace falta, no con la página. Sin internet
 * falla, así que quien lo pide decide qué hacer. La próxima vez se intenta de nuevo.
 */
export async function pedirClienteNavegador() {
  const { crearClienteNavegador } = await import("./navegador");
  return crearClienteNavegador();
}
