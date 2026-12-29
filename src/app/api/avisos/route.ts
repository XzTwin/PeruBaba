import { enviarCorreos } from "@/lib/avisos/avisar";
import { enviarCorreosDeReclamos } from "@/lib/avisos/reclamos";
import { atenderReloj } from "@/lib/reloj";

/** Lo llama Supabase Cron cada cinco minutos: docs/guia-supabase.md. */
export const POST = (request: Request) =>
  atenderReloj(request, { mensajes: enviarCorreos, reclamos: enviarCorreosDeReclamos });
