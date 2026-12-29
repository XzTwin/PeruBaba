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
          suspendido_en: string | null;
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
          suspendido_en?: string | null;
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
          suspendido_en?: string | null;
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
          motivo_suspension: string | null;
        };
        Insert: {
          id: string;
          terminos_version: string;
          terminos_aceptados_en?: string;
          avisos_correo?: boolean;
          correo_enviado_en?: string | null;
          motivo_suspension?: string | null;
        };
        Update: {
          id?: string;
          terminos_version?: string;
          terminos_aceptados_en?: string;
          avisos_correo?: boolean;
          correo_enviado_en?: string | null;
          motivo_suspension?: string | null;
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
          motivo_retiro: string | null;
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
      bloqueos: {
        Row: { persona_id: string; bloqueado_id: string; creado_en: string };
        Insert: { bloqueado_id: string };
        Update: never;
        Relationships: [
          {
            foreignKeyName: "bloqueos_bloqueado_id_fkey";
            columns: ["bloqueado_id"];
            isOneToOne: false;
            referencedRelation: "perfiles";
            referencedColumns: ["id"];
          },
        ];
      };
      // Solo se leen. Se escriben con las funciones de abajo.
      resenas: {
        Row: {
          id: string;
          autor_id: string | null;
          sobre_id: string;
          autor_vendio: boolean;
          estrellas: number;
          texto: string | null;
          creada_en: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "resenas_autor_id_fkey";
            columns: ["autor_id"];
            isOneToOne: false;
            referencedRelation: "perfiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "resenas_sobre_id_fkey";
            columns: ["sobre_id"];
            isOneToOne: false;
            referencedRelation: "perfiles";
            referencedColumns: ["id"];
          },
        ];
      };
      verificaciones: {
        Row: {
          id: string;
          persona_id: string;
          foto_path: string | null;
          situacion: string;
          motivo: string | null;
          enviada_en: string;
          revisada_en: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "verificaciones_persona_id_fkey";
            columns: ["persona_id"];
            isOneToOne: false;
            referencedRelation: "perfiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reportes: {
        Row: {
          id: string;
          tipo: string;
          objeto_id: string;
          // Vacíos si cerraron su cuenta.
          reportado_id: string | null;
          reporta_id: string | null;
          motivo: string;
          detalle: string | null;
          copia: unknown;
          creado_en: string;
          medida: string | null;
          explicacion: string | null;
          resuelto_en: string | null;
          resuelto_por: string | null;
        };
        Insert: never;
        // Solo el servidor, para borrar la copia cuando ya no hace falta.
        Update: { copia: null };
        Relationships: [
          {
            foreignKeyName: "reportes_reportado_id_fkey";
            columns: ["reportado_id"];
            isOneToOne: false;
            referencedRelation: "perfiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reportes_reporta_id_fkey";
            columns: ["reporta_id"];
            isOneToOne: false;
            referencedRelation: "perfiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reclamos: {
        Row: {
          id: string;
          anio: number;
          numero: number;
          tipo: string;
          nombre: string;
          documento_tipo: string;
          documento: string;
          correo: string;
          telefono: string | null;
          domicilio: string | null;
          apoderado: string | null;
          bien: string;
          monto_centimos: number | null;
          descripcion: string | null;
          detalle: string;
          pedido: string | null;
          por_carta: boolean;
          creado_en: string;
          responder_hasta: string;
          respuesta: string | null;
          respondido_en: string | null;
          respondido_por: string | null;
          copia_enviada_en: string | null;
          respuesta_enviada_en: string | null;
        };
        Insert: never;
        // Solo el servidor, al enviar cada correo.
        Update: { copia_enviada_en?: string; respuesta_enviada_en?: string };
        Relationships: [];
      };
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
          persona_id: string;
          persona_codigo: string;
          persona_nombre: string;
          persona_foto: string | null;
          persona_verificada: boolean;
          persona_respuesta: number | null;
          persona_suspendida: boolean;
          persona_bloqueada: boolean;
          // Vacíos si eliminaron la publicación. El título se conserva.
          publicacion_id: string | null;
          publicacion_codigo: string | null;
          titulo: string;
          precio_centimos: number | null;
          situacion: string | null;
          portada: string | null;
          // Vacíos si nadie marcó una venta entre los dos.
          venta_id: string | null;
          venta_situacion: string | null;
          venta_resenada: boolean;
          mensajes: number;
          sin_leer: number;
          leidos_por_la_otra: number;
          ultimo_texto: string;
          ultimo_mio: boolean;
          ultimo_en: string;
        }[];
      };
      marcar_vendida: {
        Args: { p_publicacion: string; p_comprador?: string; p_mensaje?: string; p_texto?: string };
        Returns: undefined;
      };
      responder_venta: {
        Args: { p_venta: string; p_compro: boolean; p_mensaje: string; p_texto: string };
        Returns: undefined;
      };
      dejar_resena: {
        Args: { p_venta: string; p_estrellas: number; p_texto?: string };
        Returns: string;
      };
      mis_ventas: {
        Args: Record<never, never>;
        Returns: {
          id: string;
          soy_vendedor: boolean;
          titulo: string;
          precio_centimos: number;
          situacion: string;
          creada_en: string;
          conversacion: string | null;
          persona_id: string;
          persona_codigo: string;
          persona_nombre: string;
          persona_bloqueada: boolean;
          vendedor_id: string;
          publicacion_codigo: string | null;
          portada: string | null;
          mis_estrellas: number | null;
          mi_texto: string | null;
          la_retiraron: boolean | null;
          su_resena: string | null;
          sus_estrellas: number | null;
          su_texto: string | null;
        }[];
      };
      reportar: {
        Args: { p_tipo: string; p_objeto: string; p_motivo: string; p_detalle?: string };
        Returns: undefined;
      };
      pedir_verificacion: { Args: { p_foto: string }; Returns: undefined };
      cancelar_verificacion: { Args: Record<never, never>; Returns: undefined };
      borrar_mi_cuenta: { Args: Record<never, never>; Returns: undefined };
      presentar_reclamo: {
        Args: {
          p_id: string;
          p_tipo: string;
          p_nombre: string;
          p_documento_tipo: string;
          p_documento: string;
          p_correo: string;
          p_detalle: string;
          p_bien?: string;
          p_telefono?: string;
          p_domicilio?: string;
          p_apoderado?: string;
          p_monto_centimos?: number;
          p_descripcion?: string;
          p_pedido?: string;
          p_por_carta?: boolean;
        };
        Returns: { anio: number; numero: number; creado_en: string; responder_hasta: string }[];
      };
      // Solo para administradores.
      soy_administrador: { Args: Record<never, never>; Returns: boolean };
      resolver_reporte: {
        Args: { p_reporte: string; p_medida: string; p_explicacion?: string };
        // Null si esa persona cerró su cuenta.
        Returns: string | null;
      };
      deshacer_medida: { Args: { p_reporte: string }; Returns: string | null };
      resolver_verificacion: {
        Args: { p_verificacion: string; p_huella?: string; p_motivo?: string };
        Returns: string;
      };
      responder_reclamo: { Args: { p_reclamo: string; p_respuesta: string }; Returns: undefined };
      // Solo para el servidor.
      archivos_sueltos: {
        Args: Record<never, never>;
        Returns: { almacen: string; ruta: string }[];
      };
      correos_para_avisar: {
        Args: { p_persona?: string };
        Returns: { persona_id: string; correo: string; nombre: string }[];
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
