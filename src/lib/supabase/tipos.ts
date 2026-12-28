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
        Row: {
          id: string;
          terminos_version: string;
          terminos_aceptados_en: string;
          avisos_correo: boolean;
          correo_enviado_en: string | null;
        };
        Insert: {
          id: string;
          terminos_version: string;
          terminos_aceptados_en?: string;
          avisos_correo?: boolean;
          correo_enviado_en?: string | null;
        };
        Update: {
          id?: string;
          terminos_version?: string;
          terminos_aceptados_en?: string;
          avisos_correo?: boolean;
          correo_enviado_en?: string | null;
        };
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
      // Solo se leen. Se escriben con las funciones de abajo.
      conversaciones: {
        Row: {
          id: string;
          codigo: string;
          publicacion_id: string | null;
          titulo: string;
          comprador_id: string;
          vendedor_id: string;
          mensajes: number;
          leidos_comprador: number;
          leidos_vendedor: number;
          creada_en: string;
          ultimo_en: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      mensajes: {
        Row: {
          id: string;
          conversacion_id: string;
          numero: number;
          autor_id: string;
          texto: string;
          enviado_en: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      dispositivos: {
        Row: {
          endpoint: string;
          persona_id: string;
          clave: string;
          secreto: string;
          guardado_en: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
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
      escribir_a_vendedor: {
        Args: { p_publicacion: string; p_id: string; p_texto: string };
        Returns: string;
      };
      enviar_mensaje: {
        Args: { p_conversacion: string; p_id: string; p_texto: string };
        Returns: { numero: number; enviado_en: string }[];
      };
      marcar_leidos: {
        Args: { p_conversacion: string; p_hasta: number };
        Returns: undefined;
      };
      mis_mensajes_sin_leer: { Args: Record<never, never>; Returns: number };
      mis_conversaciones: {
        Args: { p_codigo?: string };
        Returns: {
          id: string;
          codigo: string;
          soy_vendedor: boolean;
          vendedor_id: string;
          persona_codigo: string;
          persona_nombre: string;
          persona_foto: string | null;
          persona_verificada: boolean;
          persona_respuesta: number | null;
          // Vacíos si eliminaron la publicación. El título se conserva.
          publicacion_id: string | null;
          publicacion_codigo: string | null;
          titulo: string;
          precio_centimos: number | null;
          situacion: string | null;
          portada: string | null;
          mensajes: number;
          sin_leer: number;
          leidos_por_la_otra: number;
          ultimo_texto: string;
          ultimo_mio: boolean;
          ultimo_en: string;
        }[];
      };
      guardar_dispositivo: {
        Args: { p_endpoint: string; p_clave: string; p_secreto: string };
        Returns: undefined;
      };
      quitar_dispositivo: { Args: { p_endpoint: string }; Returns: undefined };
      avisos_de_mensaje: {
        Args: { p_mensaje: string };
        Returns: {
          endpoint: string;
          clave: string;
          secreto: string;
          conversacion: string;
          de: string;
          titulo: string;
          texto: string;
        }[];
      };
      correos_pendientes: {
        Args: { p_minutos?: number };
        Returns: {
          persona_id: string;
          correo: string;
          nombre: string;
          conversacion_id: string;
          conversacion: string;
          de: string;
          titulo: string;
          primero: number;
          texto: string;
          sin_leer: number;
        }[];
      };
      anotar_correo: {
        Args: { p_persona: string; p_conversaciones: string[] };
        Returns: undefined;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
