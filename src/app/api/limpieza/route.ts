import { borrarArchivosSueltos, borrarCopiasDeReportes, recordarPendientes } from "@/lib/limpieza";
import { atenderReloj } from "@/lib/reloj";

/** Lo llama Supabase Cron una vez al día: docs/guia-supabase.md. */
export const POST = (request: Request) =>
  atenderReloj(request, {
    archivos: borrarArchivosSueltos,
    copias: borrarCopiasDeReportes,
    pendientes: recordarPendientes,
  });
