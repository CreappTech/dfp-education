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
  | 'SUPER_ADMIN'

/** Roles con acceso total al sistema (SUPER_ADMIN se comporta como GENERAL). */
export const FULL_ACCESS_ROLES: readonly UserRole[] = ['SUPER_ADMIN', 'COORDINADOR_GENERAL'] as const

export function hasFullAccess(role: UserRole): boolean {
  return FULL_ACCESS_ROLES.includes(role)
}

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

export interface Sede {
  id: string
  name: string
  municipio_id: string
  barrio: string | null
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
  estado_asignacion: 'pendiente' | 'asignado'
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
  // Pendiente de asignación
  isPendingAssignment: boolean
}

// Role display config
export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Administrador',
  COORDINADOR_GENERAL: 'Coordinador General',
  COORDINADOR_PAIS: 'Coordinador de País',
  COORDINADOR_SEDE: 'Coordinador de Sede',
  TUTOR_GRUPO: 'Tutor de Grupo',
  COORDINADOR_PROGRAMA: 'Coordinador de Programa',
}

export const ROLE_COLORS: Record<UserRole, string> = {
  SUPER_ADMIN: 'bg-purple-50 text-purple-700',
  COORDINADOR_GENERAL: 'bg-[#EFF4FF] text-primary',
  COORDINADOR_PAIS: 'bg-[#EFF4FF] text-primary',
  COORDINADOR_SEDE: 'bg-[#EFF4FF] text-primary',
  TUTOR_GRUPO: 'bg-[#EFF4FF] text-primary',
  COORDINADOR_PROGRAMA: 'bg-[#EFF4FF] text-primary',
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
  barrio: string | null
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

// ---- Módulo Grupos & Rotación de Tutores (spec 00019-00021) ----------------

export type Alumno = {
  id: string
  solicitud_id: string
  nombres: string
  apellidos: string
  fecha_nacimiento: string
  menor_edad: boolean
  tipo_documento: string
  numero_documento: string
  sexo: 'M' | 'F' | 'O' | null
  programa_id: string
  sede_id: string
  created_at: string
}

export type GrupoEstado = 'activo' | 'cerrado'

export interface Grupo {
  id: string
  programa_id: string
  sede_id: string
  nombre: string
  estado: GrupoEstado
  creado_por: string
  created_at: string
}

export interface GrupoAlumno {
  id: string
  grupo_id: string
  alumno_id: string
  fecha_ingreso: string
  fecha_salida: string | null
  registrado_por: string
  created_at: string
}

export type GrupoTutorMotivo =
  | 'rotacion_programada'
  | 'reemplazo_extendido'
  | 'otro'

export interface GrupoTutorAsignacion {
  id: string
  grupo_id: string
  tutor_id: string
  fecha_inicio: string
  fecha_fin: string | null
  motivo: GrupoTutorMotivo
  asignado_por: string
  created_at: string
}

export type CicloEstado = 'activo' | 'cerrado'

export interface CicloRotacion {
  id: string
  programa_id: string
  duracion_semanas: number
  fecha_inicio_ciclo: string
  estado: CicloEstado
  creado_por: string
  created_at: string
}

export interface CicloRotacionTutor {
  ciclo_id: string
  tutor_id: string
  orden: number
}

export type TipoReemplazo = 'incapacidad' | 'permiso' | 'otro'

export interface ReemplazoTutor {
  id: string
  grupo_id: string
  fecha: string
  tutor_titular_id: string
  tutor_suplente_id: string
  motivo: TipoReemplazo
  autorizado_por: string
  created_at: string
}

export interface SesionClase {
  id: string
  grupo_id: string
  fecha: string
  tutor_id: string
  creado_por: string
  created_at: string
}

export type AsistenciaEstado = 'presente' | 'ausente' | 'tarde' | 'justificado'

export interface Asistencia {
  id: string
  sesion_id: string
  alumno_id: string
  estado: AsistenciaEstado
  observacion: string | null
  registrado_por: string
  created_at: string
}

/** Fila de rotación propuesta por previsualizar_rotacion RPC. */
export interface PropuestaRotacion {
  grupo_id: string
  tutor_id: string
  fecha_inicio: string
  fecha_fin: string
}

// Constants / labels ---------------------------------------------------------
export const GRUPO_ESTADO_LABELS: Record<GrupoEstado, string> = {
  activo: 'Activo',
  cerrado: 'Cerrado',
}

export const ASISTENCIA_ESTADOS: AsistenciaEstado[] = [
  'presente',
  'ausente',
  'tarde',
  'justificado',
]

export const ASISTENCIA_LABELS: Record<AsistenciaEstado, string> = {
  presente: 'Presente',
  ausente: 'Ausente',
  tarde: 'Llegó tarde',
  justificado: 'Justificado',
}

export const REEMPLAZO_MOTIVO_OPTIONS: { value: TipoReemplazo; label: string }[] = [
  { value: 'incapacidad', label: 'Incapacidad' },
  { value: 'permiso', label: 'Permiso' },
  { value: 'otro', label: 'Otro' },
]

// ---- Módulo Inventario de Recursos Didácticos (00031) ----------------------

export interface Modulo {
  id: string
  programa_id: string
  nombre: string
  descripcion: string | null
  orden: number
  activo: boolean
  creado_por: string
  created_at: string
}

export type MaterialUnidad = 'pieza' | 'kit' | 'paquete'

export interface Material {
  id: string
  modulo_id: string
  nombre: string
  descripcion: string | null
  unidad: MaterialUnidad
  activo: boolean
  creado_por: string
  created_at: string
}

export type InventarioEstado = 'pendiente' | 'parcial' | 'completo'

export interface InventarioSede {
  id: string
  material_id: string
  sede_id: string
  cantidad_solicitada: number
  cantidad_recibida: number | null
  estado: InventarioEstado
  solicitado_por: string
  fecha_solicitud: string
  fecha_recepcion: string | null
  notas: string | null
  created_at: string
  updated_at: string
}

export type MotivoNoEntrega =
  | 'ausente'
  | 'no_retiro'
  | 'material_insuficiente'
  | 'retiro_programa'
  | 'danado'
  | 'otro'

export interface DistribucionAlumno {
  id: string
  inventario_sede_id: string
  alumno_id: string
  entregado: boolean
  fecha_entrega: string | null
  motivo_no_entrega: MotivoNoEntrega | null
  notas: string | null
  registrado_por: string
  created_at: string
  updated_at: string
}

export const MATERIAL_UNIDAD_LABELS: Record<MaterialUnidad, string> = {
  pieza: 'Pieza',
  kit: 'Kit',
  paquete: 'Paquete',
}

export const MATERIAL_UNIDAD_OPTIONS: { value: MaterialUnidad; label: string }[] = [
  { value: 'pieza', label: 'Pieza' },
  { value: 'kit', label: 'Kit' },
  { value: 'paquete', label: 'Paquete' },
]

export const INVENTARIO_ESTADO_LABELS: Record<InventarioEstado, string> = {
  pendiente: 'Pendiente',
  parcial: 'Recepción parcial',
  completo: 'Completo',
}

export const MOTIVO_NO_ENTREGA_LABELS: Record<MotivoNoEntrega, string> = {
  ausente: 'Ausente el día de entrega',
  no_retiro: 'No retiró el material',
  material_insuficiente: 'Material insuficiente',
  retiro_programa: 'Se retiró del programa',
  danado: 'Material dañado',
  otro: 'Otro',
}

export const MOTIVO_NO_ENTREGA_OPTIONS: { value: MotivoNoEntrega; label: string }[] = [
  { value: 'ausente', label: 'Ausente el día de entrega' },
  { value: 'no_retiro', label: 'No retiró el material' },
  { value: 'material_insuficiente', label: 'Material insuficiente' },
  { value: 'retiro_programa', label: 'Se retiró del programa' },
  { value: 'danado', label: 'Material dañado' },
  { value: 'otro', label: 'Otro' },
]
