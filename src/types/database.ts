// ============================================================
// Programa Social DFP — TypeScript Types
// Generated from Phase 1 schema
// ============================================================

export type UserRole =
  | 'COORDINADOR_GENERAL'
  | 'COORDINADOR_PAIS'
  | 'COORDINADOR_SEDE'
  | 'TUTOR_GRUPO'
  | 'COORDINADOR_PROGRAMA'
  | 'OFICIAL_DATOS'
  | 'PSICOSOCIAL'

export interface Profile {
  id: string
  full_name: string
  role: UserRole
  is_active: boolean
  phone: string | null
  bio: string | null
  created_at: string
  updated_at: string
}

export interface Country {
  id: string
  name: string
  code: string
  is_active: boolean
  created_at: string
}

export interface Departamento {
  id: string
  country_id: string
  name: string
  code: string | null
  is_active: boolean
  created_at: string
}

export interface Municipio {
  id: string
  departamento_id: string
  name: string
  is_active: boolean
  created_at: string
}

export interface Barrio {
  id: string
  municipio_id: string
  name: string
  is_active: boolean
  created_at: string
}

export interface Sede {
  id: string
  name: string
  municipio_id: string
  barrio_id: string | null
  address: string | null
  is_active: boolean
  created_at: string
}

export interface CoordinadorSede {
  id: string
  user_id: string
  sede_id: string
  created_at: string
}

export interface CoordinadorPais {
  id: string
  user_id: string
  country_id: string
  created_at: string
}

export interface Programa {
  id: string
  name: string
  description: string | null
  is_active: boolean
  created_at: string
}

export interface AuditLog {
  id: string
  actor_user_id: string | null
  actor_role: UserRole | null
  action: string
  entity: string
  entity_id: string | null
  ip_address: string | null
  user_agent: string | null
  created_at: string
}

// Multirole: membership con alcance territorial (RN-P07)
export interface Membership {
  id: string
  user_id: string
  role: UserRole
  sede_id: string | null
  programa_id: string | null
  country_id: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

// Contexto activo seleccionado por el usuario
export interface ActiveContext {
  user_id: string
  membership_id: string
  updated_at: string
}

// Extended profile with territory info (for dashboard context)
export interface UserProfile extends Profile {
  sedes?: Sede[]
  paises?: Country[]
}

// Dashboard context passed to client components
export interface DashboardUser {
  id: string
  fullName: string
  role: UserRole
  email: string
  sedes: string[]
  paises: string[]
  // Multi-role context
  memberships: Membership[]
  activeMembershipId: string | null
  sedeId: string | null
  programaId: string | null
  countryId: string | null
}

// Role display config
export const ROLE_LABELS: Record<UserRole, string> = {
  COORDINADOR_GENERAL: 'Coordinador General',
  COORDINADOR_PAIS: 'Coordinador de País',
  COORDINADOR_SEDE: 'Coordinador de Sede',
  TUTOR_GRUPO: 'Tutor de Grupo',
  COORDINADOR_PROGRAMA: 'Coordinador de Programa',
  OFICIAL_DATOS: 'Oficial de Datos',
  PSICOSOCIAL: 'Psicosocial',
}

export const ROLE_COLORS: Record<UserRole, string> = {
  COORDINADOR_GENERAL: 'bg-[#EFF4FF] text-primary',
  COORDINADOR_PAIS: 'bg-[#EFF4FF] text-primary',
  COORDINADOR_SEDE: 'bg-[#EFF4FF] text-primary',
  TUTOR_GRUPO: 'bg-[#EFF4FF] text-primary',
  COORDINADOR_PROGRAMA: 'bg-[#EFF4FF] text-primary',
  OFICIAL_DATOS: 'bg-[#EFF4FF] text-primary',
  PSICOSOCIAL: 'bg-[#EFF4FF] text-primary',
}

// ---- Solicitudes (Formulario 1 / Intake) ------------------------------

export type SolicitudEstado = 'pendiente' | 'confirmado' | 'rechazado'

export type TipoDocumento = 'CC' | 'TI' | 'CE' | 'PA' | 'RC' | 'OTRO'

export type ViaSolicitud = 'interna' | 'publica'

export interface Solicitud {
  id: string
  estado: SolicitudEstado
  motivo_rechazo: string | null
  via: ViaSolicitud
  sede_id: string
  programa_id: string
  created_by: string | null
  nombres: string
  apellidos: string
  fecha_nacimiento: string
  menor_edad: boolean
  tipo_documento: TipoDocumento
  numero_documento: string
  telefono: string | null
  correo: string | null
  direccion: string | null
  pais_id: string | null
  departamento_id: string | null
  municipio_id: string | null
  barrio_id: string | null
  sexo: 'M' | 'F' | 'O' | null
  estrato: number | null
  colegio: string | null
  grado: string | null
  canal_captacion: string | null
  asiste_dfp: boolean | null
  asiste_otra_iglesia: boolean | null
  otra_iglesia_nombre: string | null
  acudiente_nombre: string | null
  acudiente_parentesco: string | null
  acudiente_tipo_documento: TipoDocumento | null
  acudiente_numero_documento: string | null
  acudiente_telefono: string | null
  acudiente_correo: string | null
  acudiente_tiene_documento_custodia: boolean | null
  created_at: string
  updated_at: string
}

export type ConsentimientoTipo = 'general' | 'habeas_data'

export interface Consentimiento {
  id: string
  solicitud_id: string
  tipo: ConsentimientoTipo
  otorgado: boolean
  version_texto: string
  ip: string | null
  otorgado_at: string
}

// Fila de bandeja con nombres resueltos
export interface SolicitudBandejaRow extends Solicitud {
  sedes: { name: string } | null
  programas: { name: string } | null
  consentimientos: Consentimiento[]
}

export const SOLICITUD_ESTADOS: SolicitudEstado[] = ['pendiente', 'confirmado', 'rechazado']

export const SOLICITUD_ESTADO_LABELS: Record<SolicitudEstado, string> = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  rechazado: 'Rechazado',
}

export const SOLICITUD_ESTADO_COLORS: Record<SolicitudEstado, string> = {
  pendiente: 'bg-amber-100 text-amber-800',
  confirmado: 'bg-emerald-100 text-emerald-800',
  rechazado: 'bg-red-100 text-red-800',
}

export const TIPO_DOCUMENTO_OPTIONS: { value: TipoDocumento; label: string }[] = [
  { value: 'CC', label: 'Cédula de Ciudadanía' },
  { value: 'TI', label: 'Tarjeta de Identidad' },
  { value: 'CE', label: 'Cédula de Extranjería' },
  { value: 'PA', label: 'Pasaporte' },
  { value: 'RC', label: 'Registro Civil' },
  { value: 'OTRO', label: 'Otro' },
]

export const SEXO_OPTIONS: { value: 'M' | 'F' | 'O'; label: string }[] = [
  { value: 'M', label: 'Masculino' },
  { value: 'F', label: 'Femenino' },
  { value: 'O', label: 'Otro' },
]

export const PARENTESCO_OPTIONS: { value: string; label: string }[] = [
  { value: 'padre', label: 'Padre' },
  { value: 'madre', label: 'Madre' },
  { value: 'abuelo', label: 'Abuelo(a)' },
  { value: 'tio', label: 'Tío(a)' },
  { value: 'hermano', label: 'Hermano(a)' },
  { value: 'otro', label: 'Otro responsable' },
]

export const CONSENTIMIENTO_LABELS: Record<ConsentimientoTipo, string> = {
  general: 'Aceptación de consentimientos del programa',
  habeas_data: 'Aceptación de tratamiento de datos (Habeas Data)',
}
