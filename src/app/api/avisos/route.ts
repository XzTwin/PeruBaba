import { timingSafeEqual } from "node:crypto";

import { enviarCorreos } from "@/lib/avisos/avisar";

/** Lo llama Supabase Cron cada cinco minutos: docs/guia-supabase.md. */
export async function POST(request: Request) {
  const esperado = Buffer.from(`Bearer ${process.env.CRON_SECRET}`);
  const recibido = Buffer.from(request.headers.get("authorization") ?? "");
  const vale = recibido.length === esperado.length && timingSafeEqual(recibido, esperado);
  if (!process.env.CRON_SECRET || !vale) return new Response(null, { status: 401 });
  return Response.json({ enviados: await enviarCorreos() });
}
