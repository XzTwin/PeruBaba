export type SupabaseLocal = {
  atender(request: Request): Promise<Response>;
  clavePublica: string;
  claveSecreta: string;
  sql<Fila = Record<string, unknown>>(texto: string, parametros?: unknown[]): Promise<Fila[]>;
  ultimoCodigo(correo: string): string | null;
  cerrar(): Promise<void>;
};

type Opciones = { semillas?: boolean; sitio?: string };

export const CLAVE_PUBLICA: string;
export function crearSupabaseLocal(opciones?: Opciones): Promise<SupabaseLocal>;
export function encenderSupabaseLocal(
  opciones?: Opciones & { puerto?: number; minutosParaCorreo?: number },
): Promise<SupabaseLocal & { url: string; entorno: Record<string, string> }>;
