/**
 * Forma de la base de datos. Se mantiene a mano junto con cada migración. Con el
 * proyecto de la nube enlazado se puede generar:
 * `npx supabase gen types --remote --schema public`.
 */
export type Database = {
  public: {
    Tables: {
      distritos: {
        Row: {
          id: string;
          nombre: string;
          provincia: string;
          latitud: number;
          longitud: number;
        };
        Insert: {
          id: string;
          nombre: string;
          provincia: string;
          latitud: number;
          longitud: number;
        };
        Update: {
          id?: string;
          nombre?: string;
          provincia?: string;
          latitud?: number;
          longitud?: number;
        };
        Relationships: [];
      };
      perfiles: {
        Row: {
          id: string;
          codigo: string;
          nombre: string;
          distrito_id: string;
          foto_path: string | null;
          vende_desde: string | null;
          verificado_en: string | null;
          resenas_total: number;
          resenas_promedio: number | null;
          respuesta_minutos: number | null;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: {
          id: string;
          codigo?: string;
          nombre: string;
          distrito_id: string;
          foto_path?: string | null;
          vende_desde?: string | null;
          verificado_en?: string | null;
          resenas_total?: number;
          resenas_promedio?: number | null;
          respuesta_minutos?: number | null;
          creado_en?: string;
          actualizado_en?: string;
        };
        Update: {
          id?: string;
          codigo?: string;
          nombre?: string;
          distrito_id?: string;
          foto_path?: string | null;
          vende_desde?: string | null;
          verificado_en?: string | null;
          resenas_total?: number;
          resenas_promedio?: number | null;
          respuesta_minutos?: number | null;
          creado_en?: string;
          actualizado_en?: string;
        };
        Relationships: [
          {
            foreignKeyName: "perfiles_distrito_id_fkey";
            columns: ["distrito_id"];
            isOneToOne: false;
            referencedRelation: "distritos";
            referencedColumns: ["id"];
          },
        ];
      };
      perfiles_privados: {
        Row: { id: string; terminos_version: string; terminos_aceptados_en: string };
        Insert: { id: string; terminos_version: string; terminos_aceptados_en?: string };
        Update: { id?: string; terminos_version?: string; terminos_aceptados_en?: string };
        Relationships: [
          {
            foreignKeyName: "perfiles_privados_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "perfiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      crear_mi_perfil: {
        Args: { p_nombre: string; p_distrito_id: string; p_terminos_version: string };
        Returns: string;
      };
      activar_ventas: { Args: never; Returns: string };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
