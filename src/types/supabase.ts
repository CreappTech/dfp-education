export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      active_context: {
        Row: {
          membership_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          membership_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          membership_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "active_context_membership_id_fkey"
            columns: ["membership_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "active_context_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_role: Database["public"]["Enums"]["user_role"] | null
          actor_user_id: string | null
          created_at: string
          entity: string
          entity_id: string | null
          id: string
          ip_address: unknown
          user_agent: string | null
        }
        Insert: {
          action: string
          actor_role?: Database["public"]["Enums"]["user_role"] | null
          actor_user_id?: string | null
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: string
          ip_address?: unknown
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_role?: Database["public"]["Enums"]["user_role"] | null
          actor_user_id?: string | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: string
          ip_address?: unknown
          user_agent?: string | null
        }
        Relationships: []
      }
      barrios: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          municipio_id: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          municipio_id: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          municipio_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "barrios_municipio_id_fkey"
            columns: ["municipio_id"]
            isOneToOne: false
            referencedRelation: "municipios"
            referencedColumns: ["id"]
          },
        ]
      }
      consentimientos: {
        Row: {
          id: string
          ip: string | null
          otorgado: boolean
          otorgado_at: string
          solicitud_id: string
          tipo: string
          version_texto: string
        }
        Insert: {
          id?: string
          ip?: string | null
          otorgado: boolean
          otorgado_at?: string
          solicitud_id: string
          tipo: string
          version_texto?: string
        }
        Update: {
          id?: string
          ip?: string | null
          otorgado?: boolean
          otorgado_at?: string
          solicitud_id?: string
          tipo?: string
          version_texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "consentimientos_solicitud_id_fkey"
            columns: ["solicitud_id"]
            isOneToOne: false
            referencedRelation: "solicitudes"
            referencedColumns: ["id"]
          },
        ]
      }
      coordinador_pais: {
        Row: {
          country_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          country_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          country_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coordinador_pais_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coordinador_pais_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coordinador_sede: {
        Row: {
          created_at: string
          id: string
          sede_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          sede_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          sede_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coordinador_sede_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coordinador_sede_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      countries: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          name: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      departamentos: {
        Row: {
          code: string | null
          country_id: string
          created_at: string
          id: string
          is_active: boolean
          name: string
        }
        Insert: {
          code?: string | null
          country_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          code?: string | null
          country_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "departamentos_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          country_id: string | null
          created_at: string
          estado_asignacion: string
          id: string
          is_active: boolean
          programa_id: string | null
          role: Database["public"]["Enums"]["user_role"]
          sede_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          country_id?: string | null
          created_at?: string
          estado_asignacion?: string
          id?: string
          is_active?: boolean
          programa_id?: string | null
          role: Database["public"]["Enums"]["user_role"]
          sede_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          country_id?: string | null
          created_at?: string
          estado_asignacion?: string
          id?: string
          is_active?: boolean
          programa_id?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          sede_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "programas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      municipios: {
        Row: {
          created_at: string
          departamento_id: string
          id: string
          is_active: boolean
          name: string
        }
        Insert: {
          created_at?: string
          departamento_id: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          created_at?: string
          departamento_id?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "municipios_departamento_fkey"
            columns: ["departamento_id"]
            isOneToOne: false
            referencedRelation: "departamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      perfiles: {
        Row: {
          bio: string | null
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        Insert: {
          bio?: string | null
          created_at?: string
          full_name: string
          id: string
          is_active?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          bio?: string | null
          created_at?: string
          full_name?: string
          id?: string
          is_active?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
      programas: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      sedes: {
        Row: {
          address: string | null
          barrio_id: string | null
          created_at: string
          id: string
          is_active: boolean
          municipio_id: string
          name: string
        }
        Insert: {
          address?: string | null
          barrio_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          municipio_id: string
          name: string
        }
        Update: {
          address?: string | null
          barrio_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          municipio_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "sedes_barrio_id_fkey"
            columns: ["barrio_id"]
            isOneToOne: false
            referencedRelation: "barrios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sedes_city_id_fkey"
            columns: ["municipio_id"]
            isOneToOne: false
            referencedRelation: "municipios"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitudes: {
        Row: {
          acudiente_correo: string | null
          acudiente_nombre: string | null
          acudiente_numero_documento: string | null
          acudiente_parentesco: string | null
          acudiente_telefono: string | null
          acudiente_tiene_documento_custodia: boolean | null
          acudiente_tipo_documento: string | null
          apellidos: string
          asiste_dfp: boolean | null
          asiste_otra_iglesia: boolean | null
          barrio_id: string | null
          canal_captacion: string | null
          colegio: string | null
          correo: string | null
          created_at: string
          created_by: string | null
          departamento_id: string | null
          direccion: string | null
          estado: string
          estrato: number | null
          fecha_nacimiento: string
          grado: string | null
          id: string
          menor_edad: boolean
          motivo_rechazo: string | null
          municipio_id: string | null
          nombres: string
          numero_documento: string
          otra_iglesia_nombre: string | null
          pais_id: string | null
          programa_id: string
          sede_id: string
          sexo: string | null
          telefono: string | null
          tipo_documento: string
          updated_at: string
          via: string
        }
        Insert: {
          acudiente_correo?: string | null
          acudiente_nombre?: string | null
          acudiente_numero_documento?: string | null
          acudiente_parentesco?: string | null
          acudiente_telefono?: string | null
          acudiente_tiene_documento_custodia?: boolean | null
          acudiente_tipo_documento?: string | null
          apellidos: string
          asiste_dfp?: boolean | null
          asiste_otra_iglesia?: boolean | null
          barrio_id?: string | null
          canal_captacion?: string | null
          colegio?: string | null
          correo?: string | null
          created_at?: string
          created_by?: string | null
          departamento_id?: string | null
          direccion?: string | null
          estado?: string
          estrato?: number | null
          fecha_nacimiento: string
          grado?: string | null
          id?: string
          menor_edad: boolean
          motivo_rechazo?: string | null
          municipio_id?: string | null
          nombres: string
          numero_documento: string
          otra_iglesia_nombre?: string | null
          pais_id?: string | null
          programa_id: string
          sede_id: string
          sexo?: string | null
          telefono?: string | null
          tipo_documento: string
          updated_at?: string
          via: string
        }
        Update: {
          acudiente_correo?: string | null
          acudiente_nombre?: string | null
          acudiente_numero_documento?: string | null
          acudiente_parentesco?: string | null
          acudiente_telefono?: string | null
          acudiente_tiene_documento_custodia?: boolean | null
          acudiente_tipo_documento?: string | null
          apellidos?: string
          asiste_dfp?: boolean | null
          asiste_otra_iglesia?: boolean | null
          barrio_id?: string | null
          canal_captacion?: string | null
          colegio?: string | null
          correo?: string | null
          created_at?: string
          created_by?: string | null
          departamento_id?: string | null
          direccion?: string | null
          estado?: string
          estrato?: number | null
          fecha_nacimiento?: string
          grado?: string | null
          id?: string
          menor_edad?: boolean
          motivo_rechazo?: string | null
          municipio_id?: string | null
          nombres?: string
          numero_documento?: string
          otra_iglesia_nombre?: string | null
          pais_id?: string | null
          programa_id?: string
          sede_id?: string
          sexo?: string | null
          telefono?: string | null
          tipo_documento?: string
          updated_at?: string
          via?: string
        }
        Relationships: [
          {
            foreignKeyName: "solicitudes_barrio_id_fkey"
            columns: ["barrio_id"]
            isOneToOne: false
            referencedRelation: "barrios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_departamento_id_fkey"
            columns: ["departamento_id"]
            isOneToOne: false
            referencedRelation: "departamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_municipio_id_fkey"
            columns: ["municipio_id"]
            isOneToOne: false
            referencedRelation: "municipios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_pais_id_fkey"
            columns: ["pais_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "programas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      active_membership: {
        Args: never
        Returns: {
          country_id: string | null
          created_at: string
          estado_asignacion: string
          id: string
          is_active: boolean
          programa_id: string | null
          role: Database["public"]["Enums"]["user_role"]
          sede_id: string | null
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "memberships"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cambiar_estado_solicitud: {
        Args: {
          p_ip?: unknown
          p_motivo?: string
          p_nuevo_estado: string
          p_solicitud_id: string
          p_user_agent?: string
        }
        Returns: undefined
      }
      catalogo_publico: { Args: never; Returns: Json }
      crear_membresia: {
        Args: {
          p_country_id?: string
          p_estado_asignacion?: string
          p_ip?: unknown
          p_is_active?: boolean
          p_programa_id?: string
          p_role: Database["public"]["Enums"]["user_role"]
          p_sede_id?: string
          p_user_agent?: string
          p_user_id: string
        }
        Returns: string
      }
      ctx_country_id: { Args: never; Returns: string }
      ctx_programa_id: { Args: never; Returns: string }
      ctx_sede_id: { Args: never; Returns: string }
      editar_membresia: {
        Args: {
          p_country_id?: string
          p_estado_asignacion?: string
          p_ip?: unknown
          p_is_active?: boolean
          p_membership_id: string
          p_programa_id?: string
          p_role: Database["public"]["Enums"]["user_role"]
          p_sede_id?: string
          p_user_agent?: string
        }
        Returns: string
      }
      in_ctx_country: { Args: { p_user_id: string }; Returns: boolean }
      in_ctx_programa: { Args: { p_user_id: string }; Returns: boolean }
      log_audit: {
        Args: {
          p_action: string
          p_entity: string
          p_entity_id?: string
          p_ip?: unknown
          p_user_agent?: string
        }
        Returns: string
      }
      registrar_solicitud: {
        Args: { p_data: Json; p_ip?: unknown; p_user_agent?: string }
        Returns: string
      }
      revocar_membresia: {
        Args: { p_ip?: unknown; p_membership_id: string; p_user_agent?: string }
        Returns: undefined
      }
      seleccionar_contexto: {
        Args: { p_membership_id: string }
        Returns: undefined
      }
      user_role: {
        Args: never
        Returns: Database["public"]["Enums"]["user_role"]
      }
      usuario_sedes_ids: { Args: never; Returns: string[] }
    }
    Enums: {
      user_role:
        | "COORDINADOR_GENERAL"
        | "COORDINADOR_PAIS"
        | "COORDINADOR_SEDE"
        | "TUTOR_GRUPO"
        | "COORDINADOR_PROGRAMA"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      user_role: [
        "COORDINADOR_GENERAL",
        "COORDINADOR_PAIS",
        "COORDINADOR_SEDE",
        "TUTOR_GRUPO",
        "COORDINADOR_PROGRAMA",
      ],
    },
  },
} as const