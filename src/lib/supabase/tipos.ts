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
      categorias: {
        Row: {
          id: string;
          nombre: string;
          orden: number;
          icono: string;
          palabras: string[];
          palabras_decisivas: string[];
          clave: string;
        };
        Insert: {
          id: string;
          nombre: string;
          orden: number;
          icono: string;
          palabras?: string[];
          palabras_decisivas?: string[];
        };
        Update: {
          id?: string;
          nombre?: string;
          orden?: number;
          icono?: string;
          palabras?: string[];
          palabras_decisivas?: string[];
        };
        Relationships: [];
      };
      atributos: {
        Row: {
          categoria_id: string;
          id: string;
          nombre: string;
          pregunta: string;
          ayuda: string | null;
          falta: string | null;
          varias: boolean;
          libre: boolean;
          en_tarjeta: boolean;
          orden: number;
        };
        Insert: {
          categoria_id: string;
          id: string;
          nombre: string;
          pregunta: string;
          ayuda?: string | null;
          falta?: string | null;
          varias?: boolean;
          libre?: boolean;
          en_tarjeta?: boolean;
          orden: number;
        };
        Update: {
          categoria_id?: string;
          id?: string;
          nombre?: string;
          pregunta?: string;
          ayuda?: string | null;
          falta?: string | null;
          varias?: boolean;
          libre?: boolean;
          en_tarjeta?: boolean;
          orden?: number;
        };
        Relationships: [
          {
            foreignKeyName: "atributos_categoria_id_fkey";
            columns: ["categoria_id"];
            isOneToOne: false;
            referencedRelation: "categorias";
            referencedColumns: ["id"];
          },
        ];
      };
      opciones: {
        Row: {
          categoria_id: string;
          atributo_id: string;
          id: string;
          nombre: string;
          frase: string | null;
          icono: string | null;
          palabras: string[];
          busqueda: string | null;
          grupos: string[] | null;
          muestra: string[] | null;
          orden: number;
        };
        Insert: {
          categoria_id: string;
          atributo_id: string;
          id: string;
          nombre: string;
          frase?: string | null;
          icono?: string | null;
          palabras?: string[];
          busqueda?: string | null;
          grupos?: string[] | null;
          muestra?: string[] | null;
          orden: number;
        };
        Update: {
          categoria_id?: string;
          atributo_id?: string;
          id?: string;
          nombre?: string;
          frase?: string | null;
          icono?: string | null;
          palabras?: string[];
          busqueda?: string | null;
          grupos?: string[] | null;
          muestra?: string[] | null;
          orden?: number;
        };
        Relationships: [
          {
            foreignKeyName: "opciones_categoria_id_atributo_id_fkey";
            columns: ["categoria_id", "atributo_id"];
            isOneToOne: false;
            referencedRelation: "atributos";
            referencedColumns: ["categoria_id", "id"];
          },
        ];
      };
      publicaciones: {
        Row: {
          id: string;
          codigo: string;
          vendedor_id: string;
          titulo: string;
          descripcion: string | null;
          precio_centimos: number;
          moneda: string;
          categoria_id: string;
          estado: string;
          detalle: string | null;
          fotos: string[];
          situacion: string;
          publicada_en: string;
          vendida_en: string | null;
          actualizado_en: string;
          atributos: Record<string, string[]>;
          clave_titulo: string;
          clave_descripcion: string;
          clave_atributos: string;
        };
        Insert: {
          id?: string;
          codigo?: string;
          vendedor_id?: string;
          titulo: string;
          descripcion?: string | null;
          precio_centimos: number;
          moneda?: string;
          categoria_id: string;
          atributos?: Record<string, string[]>;
          estado: string;
          detalle?: string | null;
          fotos: string[];
          situacion?: string;
          publicada_en?: string;
          vendida_en?: string | null;
          actualizado_en?: string;
        };
        Update: {
          id?: string;
          codigo?: string;
          vendedor_id?: string;
          titulo?: string;
          descripcion?: string | null;
          precio_centimos?: number;
          moneda?: string;
          categoria_id?: string;
          atributos?: Record<string, string[]>;
          estado?: string;
          detalle?: string | null;
          fotos?: string[];
          situacion?: string;
          publicada_en?: string;
          vendida_en?: string | null;
          actualizado_en?: string;
        };
        Relationships: [
          {
            foreignKeyName: "publicaciones_categoria_id_fkey";
            columns: ["categoria_id"];
            isOneToOne: false;
            referencedRelation: "categorias";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publicaciones_vendedor_id_fkey";
            columns: ["vendedor_id"];
            isOneToOne: false;
            referencedRelation: "perfiles";
            referencedColumns: ["id"];
          },
        ];
      };
      favoritos: {
        Row: {
          usuario_id: string;
          publicacion_id: string;
          creado_en: string;
        };
        Insert: {
          usuario_id?: string;
          publicacion_id: string;
          creado_en?: string;
        };
        Update: {
          usuario_id?: string;
          publicacion_id?: string;
          creado_en?: string;
        };
        Relationships: [
          {
            foreignKeyName: "favoritos_publicacion_id_fkey";
            columns: ["publicacion_id"];
            isOneToOne: false;
            referencedRelation: "publicaciones";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favoritos_usuario_id_fkey";
            columns: ["usuario_id"];
            isOneToOne: false;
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
      buscar_publicaciones: {
        Args: {
          p_texto?: string;
          p_categoria?: string;
          p_atributos?: Record<string, string[]>;
          p_estados?: string[];
          p_distrito?: string;
          p_precio_min?: number;
          p_precio_max?: number;
          p_cerca_de?: string;
          p_orden?: string;
          p_limite?: number;
        };
        Returns: {
          codigo: string;
          titulo: string;
          precio_centimos: number;
          categoria_id: string;
          atributos: Record<string, string[]>;
          estado: string;
          situacion: string;
          fotos: string[];
          vendedor_id: string;
          distrito_id: string;
          distrito: string;
          parcial: boolean;
          total: number;
        }[];
      };
      opciones_en_venta: {
        Args: Record<never, never>;
        Returns: { categoria_id: string; atributo_id: string; opcion_id: string; total: number }[];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
