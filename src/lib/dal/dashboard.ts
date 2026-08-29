import { createClient } from '@/lib/supabase/server'
import type { DashboardUser } from '@/types/database'

export interface DashboardActivity {
  id: string
  action: string
  entity: string
  createdAt: string
}

export interface DashboardData {
  estudiantesConfirmados: number
  estudiantesNuevosMes: number
  totalSolicitudes: number
  programasActivos: number
  sedesActivas: number
  actividadReciente: DashboardActivity[]
}

export const ACTIVIDAD_LABELS: Record<string, string> = {
  SOLICITUD_REGISTRADA: 'Nueva solicitud registrada',
  SOLICITUD_CONFIRMADA: 'Solicitud confirmada',
  SOLICITUD_RECHAZADA: 'Solicitud rechazada',
  'catalog.create': 'Registro creado',
  'catalog.update': 'Registro actualizado',
  'catalog.activate': 'Registro activado',
  'catalog.deactivate': 'Registro desactivado',
}

const ENTITY_LABELS: Record<string, string> = {
  solicitudes: 'solicitud',
  sede: 'sede',
  programa: 'programa',
  pais: 'país',
  departamento: 'departamento',
  municipio: 'municipio',
  barrio: 'barrio',
}

export async function getDashboardData(user: DashboardUser): Promise<DashboardData> {
  const supabase = await createClient()

  const now = new Date()
  const mesActualInicio = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString()

  let solicitudesQuery = supabase.from('solicitudes').select('estado, created_at')
  if (user.sedes.length > 0) {
    solicitudesQuery = solicitudesQuery.in('sede_id', user.sedes)
  }

  let sedesQuery = supabase.from('sedes').select('id').eq('is_active', true)
  if (user.sedes.length > 0) {
    sedesQuery = sedesQuery.in('id', user.sedes)
  }

  const auditQuery = supabase
    .from('audit_log')
    .select('id, action, entity, created_at')
    .order('created_at', { ascending: false })
    .limit(10)

  const [solicitudesRes, programasRes, sedesRes, actividadRes] = await Promise.all([
    solicitudesQuery,
    supabase.from('programas').select('id').eq('is_active', true),
    sedesQuery,
    auditQuery,
  ])

  const solicitudes = (solicitudesRes.data ?? []) as { estado: string; created_at: string }[]
  const programas = (programasRes.data ?? []) as { id: string }[]
  const sedes = (sedesRes.data ?? []) as { id: string }[]
  const actividad = (actividadRes.data ?? []) as {
    id: string
    action: string
    entity: string
    created_at: string
  }[]

  const confirmados = solicitudes.filter((s) => s.estado === 'confirmado')
  const nuevosMes = confirmados.filter((s) => s.created_at >= mesActualInicio).length

  return {
    estudiantesConfirmados: confirmados.length,
    estudiantesNuevosMes: nuevosMes,
    totalSolicitudes: solicitudes.length,
    programasActivos: programas.length,
    sedesActivas: sedes.length,
    actividadReciente: actividad.map((a) => ({
      id: a.id,
      action: a.action,
      entity: a.entity,
      createdAt: a.created_at,
    })),
  }
}

export function describeActividad(a: DashboardActivity): { action: string; detail: string } {
  const action = ACTIVIDAD_LABELS[a.action] ?? a.action
  const entity =
    a.entity === 'solicitudes' ? 'solicitud' : (ENTITY_LABELS[a.entity] ?? a.entity)
  return { action, detail: `Acción sobre ${entity}` }
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime()
  const now = Date.now()
  const diffMs = Math.max(0, now - then)
  const minutes = Math.floor(diffMs / 60000)

  if (minutes < 1) return 'Hace un momento'
  if (minutes < 60) {
    return minutes === 1 ? 'Hace 1 minuto' : `Hace ${minutes} minutos`
  }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    return hours === 1 ? 'Hace 1 hora' : `Hace ${hours} horas`
  }
  const days = Math.floor(hours / 24)
  if (days === 1) return 'Ayer'
  if (days < 7) return `Hace ${days} días`
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' }).format(then)
}
