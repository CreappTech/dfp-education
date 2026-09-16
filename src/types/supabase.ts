// NOTE: Archivo generado desde el esquema remoto de Supabase (gen types typescript).
// No editar a mano.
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
    PostgrestVersion: "14.5"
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
      alumnos: {
        Row: {
          apellidos: string
          created_at: string
          fecha_nacimiento: string
          id: string
          menor_edad: boolean
          nombres: string
          numero_documento: string
          programa_id: string
          sede_id: string
          sexo: string | null
          solicitud_id: string
          tipo_documento: string
        }
        Insert: {
          apellidos: string
          created_at?: string
          fecha_nacimiento: string
          id?: string
          menor_edad: boolean
          nombres: string
          numero_documento: string
          programa_id: string
          sede_id: string
          sexo?: string | null
          solicitud_id: string
          tipo_documento: string
        }
        Update: {
          apellidos?: string
          created_at?: string
          fecha_nacimiento?: string
          id?: string
          menor_edad?: boolean
          nombres?: string
          numero_documento?: string
          programa_id?: string
          sede_id?: string
          sexo?: string | null
          solicitud_id?: string
          tipo_documento?: string
        }
        Relationships: [
          {
            foreignKeyName: "alumnos_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "programas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alumnos_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_programa"
            referencedColumns: ["programa_id"]
          },
          {
            foreignKeyName: "alumnos_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alumnos_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_sede"
            referencedColumns: ["sede_id"]
          },
          {
            foreignKeyName: "alumnos_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_sedes_sin_coordinador"
            referencedColumns: ["sede_id"]
          },
          {
            foreignKeyName: "alumnos_solicitud_id_fkey"
            columns: ["solicitud_id"]
            isOneToOne: true
            referencedRelation: "solicitudes"
            referencedColumns: ["id"]
          },
        ]
      }
      asistencias: {
        Row: {
          alumno_id: string
          created_at: string
          estado: string
          id: string
          observacion: string | null
          registrado_por: string
          sesion_id: string
        }
        Insert: {
          alumno_id: string
          created_at?: string
          estado: string
          id?: string
          observacion?: string | null
          registrado_por: string
          sesion_id: string
        }
        Update: {
          alumno_id?: string
          created_at?: string
          estado?: string
          id?: string
          observacion?: string | null
          registrado_por?: string
          sesion_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "asistencias_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: false
            referencedRelation: "alumnos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asistencias_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asistencias_sesion_id_fkey"
            columns: ["sesion_id"]
            isOneToOne: false
            referencedRelation: "sesiones_clase"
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
      ciclo_rotacion_tutores: {
        Row: {
          ciclo_id: string
          orden: number
          tutor_id: string
        }
        Insert: {
          ciclo_id: string
          orden: number
          tutor_id: string
        }
        Update: {
          ciclo_id?: string
          orden?: number
          tutor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ciclo_rotacion_tutores_ciclo_id_fkey"
            columns: ["ciclo_id"]
            isOneToOne: false
            referencedRelation: "ciclos_rotacion"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ciclo_rotacion_tutores_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ciclos_rotacion: {
        Row: {
          creado_por: string
          created_at: string
          duracion_semanas: number
          estado: string
          fecha_inicio_ciclo: string
          id: string
          programa_id: string
        }
        Insert: {
          creado_por: string
          created_at?: string
          duracion_semanas?: number
          estado?: string
          fecha_inicio_ciclo: string
          id?: string
          programa_id: string
        }
        Update: {
          creado_por?: string
          created_at?: string
          duracion_semanas?: number
          estado?: string
          fecha_inicio_ciclo?: string
          id?: string
          programa_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ciclos_rotacion_creado_por_fkey"
            columns: ["creado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ciclos_rotacion_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "programas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ciclos_rotacion_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_programa"
            referencedColumns: ["programa_id"]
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
            foreignKeyName: "coordinador_pais_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_geografia"
            referencedColumns: ["pais_id"]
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
            foreignKeyName: "coordinador_sede_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_sede"
            referencedColumns: ["sede_id"]
          },
          {
            foreignKeyName: "coordinador_sede_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_sedes_sin_coordinador"
            referencedColumns: ["sede_id"]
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
          {
            foreignKeyName: "departamentos_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_geografia"
            referencedColumns: ["pais_id"]
          },
        ]
      }
      distribucion_alumno: {
        Row: {
          alumno_id: string
          created_at: string
          entregado: boolean
          fecha_entrega: string | null
          id: string
          inventario_sede_id: string
          motivo_no_entrega: string | null
          notas: string | null
          registrado_por: string
          updated_at: string
        }
        Insert: {
          alumno_id: string
          created_at?: string
          entregado?: boolean
          fecha_entrega?: string | null
          id?: string
          inventario_sede_id: string
          motivo_no_entrega?: string | null
          notas?: string | null
          registrado_por: string
          updated_at?: string
        }
        Update: {
          alumno_id?: string
          created_at?: string
          entregado?: boolean
          fecha_entrega?: string | null
          id?: string
          inventario_sede_id?: string
          motivo_no_entrega?: string | null
          notas?: string | null
          registrado_por?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "distribucion_alumno_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: false
            referencedRelation: "alumnos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distribucion_alumno_inventario_sede_id_fkey"
            columns: ["inventario_sede_id"]
            isOneToOne: false
            referencedRelation: "inventario_sede"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distribucion_alumno_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      grupo_alumnos: {
        Row: {
          alumno_id: string
          created_at: string
          fecha_ingreso: string
          fecha_salida: string | null
          grupo_id: string
          id: string
          registrado_por: string
        }
        Insert: {
          alumno_id: string
          created_at?: string
          fecha_ingreso?: string
          fecha_salida?: string | null
          grupo_id: string
          id?: string
          registrado_por: string
        }
        Update: {
          alumno_id?: string
          created_at?: string
          fecha_ingreso?: string
          fecha_salida?: string | null
          grupo_id?: string
          id?: string
          registrado_por?: string
        }
        Relationships: [
          {
            foreignKeyName: "grupo_alumnos_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: false
            referencedRelation: "alumnos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grupo_alumnos_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grupo_alumnos_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      grupo_tutor_asignaciones: {
        Row: {
          asignado_por: string
          created_at: string
          fecha_fin: string | null
          fecha_inicio: string
          grupo_id: string
          id: string
          motivo: string
          tutor_id: string
        }
        Insert: {
          asignado_por: string
          created_at?: string
          fecha_fin?: string | null
          fecha_inicio: string
          grupo_id: string
          id?: string
          motivo?: string
          tutor_id: string
        }
        Update: {
          asignado_por?: string
          created_at?: string
          fecha_fin?: string | null
          fecha_inicio?: string
          grupo_id?: string
          id?: string
          motivo?: string
          tutor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "grupo_tutor_asignaciones_asignado_por_fkey"
            columns: ["asignado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grupo_tutor_asignaciones_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grupo_tutor_asignaciones_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      grupos: {
        Row: {
          creado_por: string
          created_at: string
          cupo: number | null
          estado: string
          id: string
          nombre: string
          programa_id: string
          sede_id: string
        }
        Insert: {
          creado_por: string
          created_at?: string
          cupo?: number | null
          estado?: string
          id?: string
          nombre: string
          programa_id: string
          sede_id: string
        }
        Update: {
          creado_por?: string
          created_at?: string
          cupo?: number | null
          estado?: string
          id?: string
          nombre?: string
          programa_id?: string
          sede_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "grupos_creado_por_fkey"
            columns: ["creado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grupos_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "programas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grupos_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_programa"
            referencedColumns: ["programa_id"]
          },
          {
            foreignKeyName: "grupos_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grupos_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_sede"
            referencedColumns: ["sede_id"]
          },
          {
            foreignKeyName: "grupos_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_sedes_sin_coordinador"
            referencedColumns: ["sede_id"]
          },
        ]
      }
      inventario_sede: {
        Row: {
          cantidad_recibida: number | null
          cantidad_solicitada: number
          created_at: string
          estado: string
          fecha_recepcion: string | null
          fecha_solicitud: string
          id: string
          material_id: string
          notas: string | null
          sede_id: string
          solicitado_por: string
          updated_at: string
        }
        Insert: {
          cantidad_recibida?: number | null
          cantidad_solicitada?: number
          created_at?: string
          estado?: string
          fecha_recepcion?: string | null
          fecha_solicitud?: string
          id?: string
          material_id: string
          notas?: string | null
          sede_id: string
          solicitado_por: string
          updated_at?: string
        }
        Update: {
          cantidad_recibida?: number | null
          cantidad_solicitada?: number
          created_at?: string
          estado?: string
          fecha_recepcion?: string | null
          fecha_solicitud?: string
          id?: string
          material_id?: string
          notas?: string | null
          sede_id?: string
          solicitado_por?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventario_sede_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventario_sede_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventario_sede_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_sede"
            referencedColumns: ["sede_id"]
          },
          {
            foreignKeyName: "inventario_sede_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_sedes_sin_coordinador"
            referencedColumns: ["sede_id"]
          },
          {
            foreignKeyName: "inventario_sede_solicitado_por_fkey"
            columns: ["solicitado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      materiales: {
        Row: {
          activo: boolean
          creado_por: string
          created_at: string
          descripcion: string | null
          id: string
          modulo_id: string
          nombre: string
          unidad: string
        }
        Insert: {
          activo?: boolean
          creado_por: string
          created_at?: string
          descripcion?: string | null
          id?: string
          modulo_id: string
          nombre: string
          unidad?: string
        }
        Update: {
          activo?: boolean
          creado_por?: string
          created_at?: string
          descripcion?: string | null
          id?: string
          modulo_id?: string
          nombre?: string
          unidad?: string
        }
        Relationships: [
          {
            foreignKeyName: "materiales_creado_por_fkey"
            columns: ["creado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materiales_modulo_id_fkey"
            columns: ["modulo_id"]
            isOneToOne: false
            referencedRelation: "modulos"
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
            foreignKeyName: "memberships_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_geografia"
            referencedColumns: ["pais_id"]
          },
          {
            foreignKeyName: "memberships_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "programas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_programa"
            referencedColumns: ["programa_id"]
          },
          {
            foreignKeyName: "memberships_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_sede"
            referencedColumns: ["sede_id"]
          },
          {
            foreignKeyName: "memberships_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_sedes_sin_coordinador"
            referencedColumns: ["sede_id"]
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
      modulos: {
        Row: {
          activo: boolean
          creado_por: string
          created_at: string
          descripcion: string | null
          id: string
          nombre: string
          orden: number
          programa_id: string
        }
        Insert: {
          activo?: boolean
          creado_por: string
          created_at?: string
          descripcion?: string | null
          id?: string
          nombre: string
          orden?: number
          programa_id: string
        }
        Update: {
          activo?: boolean
          creado_por?: string
          created_at?: string
          descripcion?: string | null
          id?: string
          nombre?: string
          orden?: number
          programa_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "modulos_creado_por_fkey"
            columns: ["creado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modulos_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "programas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modulos_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_programa"
            referencedColumns: ["programa_id"]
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
          {
            foreignKeyName: "municipios_departamento_fkey"
            columns: ["departamento_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_geografia"
            referencedColumns: ["departamento_id"]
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
      reemplazos_tutor: {
        Row: {
          autorizado_por: string
          created_at: string
          fecha: string
          grupo_id: string
          id: string
          motivo: string
          tutor_suplente_id: string
          tutor_titular_id: string
        }
        Insert: {
          autorizado_por: string
          created_at?: string
          fecha: string
          grupo_id: string
          id?: string
          motivo: string
          tutor_suplente_id: string
          tutor_titular_id: string
        }
        Update: {
          autorizado_por?: string
          created_at?: string
          fecha?: string
          grupo_id?: string
          id?: string
          motivo?: string
          tutor_suplente_id?: string
          tutor_titular_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reemplazos_tutor_autorizado_por_fkey"
            columns: ["autorizado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reemplazos_tutor_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reemplazos_tutor_tutor_suplente_id_fkey"
            columns: ["tutor_suplente_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reemplazos_tutor_tutor_titular_id_fkey"
            columns: ["tutor_titular_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sede_programas: {
        Row: {
          created_at: string
          programa_id: string
          sede_id: string
        }
        Insert: {
          created_at?: string
          programa_id: string
          sede_id: string
        }
        Update: {
          created_at?: string
          programa_id?: string
          sede_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sede_programas_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "programas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sede_programas_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_programa"
            referencedColumns: ["programa_id"]
          },
          {
            foreignKeyName: "sede_programas_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sede_programas_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_sede"
            referencedColumns: ["sede_id"]
          },
          {
            foreignKeyName: "sede_programas_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_sedes_sin_coordinador"
            referencedColumns: ["sede_id"]
          },
        ]
      }
      sedes: {
        Row: {
          address: string | null
          barrio: string | null
          created_at: string
          id: string
          is_active: boolean
          municipio_id: string
          name: string
        }
        Insert: {
          address?: string | null
          barrio?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          municipio_id: string
          name: string
        }
        Update: {
          address?: string | null
          barrio?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          municipio_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "sedes_city_id_fkey"
            columns: ["municipio_id"]
            isOneToOne: false
            referencedRelation: "municipios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sedes_city_id_fkey"
            columns: ["municipio_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_geografia"
            referencedColumns: ["municipio_id"]
          },
        ]
      }
      sesiones_clase: {
        Row: {
          creado_por: string
          created_at: string
          fecha: string
          grupo_id: string
          id: string
          tutor_id: string
        }
        Insert: {
          creado_por: string
          created_at?: string
          fecha: string
          grupo_id: string
          id?: string
          tutor_id: string
        }
        Update: {
          creado_por?: string
          created_at?: string
          fecha?: string
          grupo_id?: string
          id?: string
          tutor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sesiones_clase_creado_por_fkey"
            columns: ["creado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sesiones_clase_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sesiones_clase_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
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
          barrio: string | null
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
          barrio?: string | null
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
          barrio?: string | null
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
            foreignKeyName: "solicitudes_departamento_id_fkey"
            columns: ["departamento_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_geografia"
            referencedColumns: ["departamento_id"]
          },
          {
            foreignKeyName: "solicitudes_municipio_id_fkey"
            columns: ["municipio_id"]
            isOneToOne: false
            referencedRelation: "municipios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_municipio_id_fkey"
            columns: ["municipio_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_geografia"
            referencedColumns: ["municipio_id"]
          },
          {
            foreignKeyName: "solicitudes_pais_id_fkey"
            columns: ["pais_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_pais_id_fkey"
            columns: ["pais_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_geografia"
            referencedColumns: ["pais_id"]
          },
          {
            foreignKeyName: "solicitudes_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "programas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_programa"
            referencedColumns: ["programa_id"]
          },
          {
            foreignKeyName: "solicitudes_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_poblacion_sede"
            referencedColumns: ["sede_id"]
          },
          {
            foreignKeyName: "solicitudes_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "v_dashboard_sedes_sin_coordinador"
            referencedColumns: ["sede_id"]
          },
        ]
      }
    }
    Views: {
      v_dashboard_caracterizacion_colegio_grado: {
        Row: {
          colegio: string | null
          grado: string | null
          total: number | null
        }
        Relationships: []
      }
      v_dashboard_caracterizacion_edad_sexo: {
        Row: {
          bucket_edad: string | null
          sexo: string | null
          total: number | null
        }
        Relationships: []
      }
      v_dashboard_caracterizacion_estrato: {
        Row: {
          estrato: number | null
          total: number | null
        }
        Relationships: []
      }
      v_dashboard_cumplimiento_consentimientos: {
        Row: {
          otorgados: number | null
          pct_otorgado: number | null
          total: number | null
        }
        Relationships: []
      }
      v_dashboard_cumplimiento_por_tipo: {
        Row: {
          otorgados: number | null
          pct_otorgado: number | null
          tipo: string | null
          total: number | null
        }
        Relationships: []
      }
      v_dashboard_duplicados: {
        Row: {
          numero_documento: string | null
          ocurrencias: number | null
          pendientes: number | null
          tipo_documento: string | null
        }
        Relationships: []
      }
      v_dashboard_equipo_roles: {
        Row: {
          rol: Database["public"]["Enums"]["user_role"] | null
          total: number | null
        }
        Relationships: []
      }
      v_dashboard_funnel_estados: {
        Row: {
          estado: string | null
          total: number | null
        }
        Relationships: []
      }
      v_dashboard_motivos_rechazo: {
        Row: {
          motivo: string | null
          total: number | null
        }
        Relationships: []
      }
      v_dashboard_poblacion_geografia: {
        Row: {
          departamento: string | null
          departamento_id: string | null
          estudiantes: number | null
          municipio: string | null
          municipio_id: string | null
          pais: string | null
          pais_id: string | null
        }
        Relationships: []
      }
      v_dashboard_poblacion_programa: {
        Row: {
          estudiantes: number | null
          programa: string | null
          programa_id: string | null
        }
        Relationships: []
      }
      v_dashboard_poblacion_sede: {
        Row: {
          estudiantes: number | null
          sede: string | null
          sede_id: string | null
        }
        Relationships: []
      }
      v_dashboard_sedes_sin_coordinador: {
        Row: {
          sede: string | null
          sede_id: string | null
        }
        Insert: {
          sede?: string | null
          sede_id?: string | null
        }
        Update: {
          sede?: string | null
          sede_id?: string | null
        }
        Relationships: []
      }
      v_dashboard_tendencia_temporal: {
        Row: {
          dia: string | null
          solicitudes: number | null
        }
        Relationships: []
      }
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
      confirmar_rotacion: {
        Args: {
          p_ciclo_id: string
          p_grupos: string[]
          p_ip?: unknown
          p_num_periodos: number
          p_user_agent?: string
        }
        Returns: number
      }
      crear_membresia:
        | {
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
        | {
            Args: {
              p_country_id?: string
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
      editar_membresia:
        | {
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
        | {
            Args: {
              p_country_id?: string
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
      finalizar_asignacion_tutor: {
        Args: { p_asignacion_id: string; p_ip?: unknown; p_user_agent?: string }
        Returns: string
      }
      grupo_en_mi_alcance: { Args: { p_grupo_id: string }; Returns: boolean }
      in_ctx_country: { Args: { p_user_id: string }; Returns: boolean }
      in_ctx_programa: { Args: { p_user_id: string }; Returns: boolean }
      inventario_en_mi_alcance: {
        Args: { p_inventario_id: string }
        Returns: boolean
      }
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
      material_en_mi_alcance: {
        Args: { p_material_id: string }
        Returns: boolean
      }
      modulo_en_mi_alcance: { Args: { p_modulo_id: string }; Returns: boolean }
      nombres_de_perfiles: {
        Args: { p_user_ids: string[] }
        Returns: {
          full_name: string
          perfil_id: string
        }[]
      }
      previsualizar_rotacion: {
        Args: { p_ciclo_id: string; p_grupos: string[]; p_num_periodos: number }
        Returns: {
          fecha_fin: string
          fecha_inicio: string
          grupo_id: string
          tutor_id: string
        }[]
      }
      reemplazo_valido: {
        Args: {
          p_fecha: string
          p_grupo_id: string
          p_suplente_id: string
          p_titular_id: string
        }
        Returns: boolean
      }
      registrar_solicitud: {
        Args: { p_data: Json; p_ip?: unknown; p_user_agent?: string }
        Returns: string
      }
      revocar_membresia: {
        Args: { p_ip?: unknown; p_membership_id: string; p_user_agent?: string }
        Returns: undefined
      }
      sedes_de_mi_programa: { Args: never; Returns: string[] }
      seleccionar_contexto: {
        Args: { p_membership_id: string }
        Returns: undefined
      }
      tutor_autorizado_para_sesion: {
        Args: { p_fecha: string; p_grupo_id: string }
        Returns: string
      }
      tutor_puede_distribuir: {
        Args: { p_alumno_id: string; p_inventario_sede_id: string }
        Returns: boolean
      }
      tutores_disponibles: {
        Args: never
        Returns: {
          full_name: string
          tutor_id: string
        }[]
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
        | "OFICIAL_DATOS"
        | "PSICOSOCIAL"
        | "SUPER_ADMIN"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
        "OFICIAL_DATOS",
        "PSICOSOCIAL",
        "SUPER_ADMIN",
      ],
    },
  },
} as const

