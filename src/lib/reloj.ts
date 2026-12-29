import "server-only";

import { timingSafeEqual } from "node:crypto";

/** Solo Supabase Cron sabe la clave: docs/guia-supabase.md. */
function esElReloj(request: Request) {
  const esperado = Buffer.from(`Bearer ${process.env.CRON_SECRET}`);
  const recibido = Buffer.from(request.headers.get("authorization") ?? "");
  const vale = recibido.length === esperado.length && timingSafeEqual(recibido, esperado);
  return !!process.env.CRON_SECRET && vale;
}

/** Hace cada trabajo, aunque otro falle, y cuenta cómo le fue. */
export async function atenderReloj(request: Request, trabajos: Record<string, () => Promise<number>>) {
  if (!esElReloj(request)) return new Response(null, { status: 401 });
  const hecho: Record<string, number | null> = {};
  for (const [nombre, trabajo] of Object.entries(trabajos)) {
    hecho[nombre] = await trabajo().catch((error: unknown) => {
      console.error(nombre, error);
      return null;
    });
  }
  return Response.json(hecho, { status: Object.values(hecho).includes(null) ? 500 : 200 });
}
