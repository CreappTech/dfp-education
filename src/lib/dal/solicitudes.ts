import { createClient } from '@/lib/supabase/server'
import { CONSENTIMIENTO_VERSION } from '@/lib/consentimientos'
import { getProgramasCatalogo, getRequestMeta, getSedeFormOptions } from './catalogos'
import type { SedeFormOptions } from './catalogos'
import { getCurrentUser } from './profile'
import type { Json } from '@/types/supabase'
import type { SolicitudBandejaRow, SolicitudEstado } from '@/types/database'

export interface CampoSelect {
  id: string
  name: string
}

export interface SolicitudFormData {
  canRegistrar: boolean
  sedes: CampoSelect[]
  programas: CampoSelect[]
  territorio: SedeFormOptions
  consentimientoVersion: string
}

const ROLES_REGISTRO = [
  'COORDINADOR_GENERAL',
  'COORDINADOR_PAIS',
  'COORDINADOR_SEDE',
  'COORDINADOR_PROGRAMA',
  'TUTOR_GRUPO',
] as const

export const ROLES_BANDEJA = [
  'COORDINADOR_GENERAL',
  'COORDINADOR_PAIS',
  'COORDINADOR_SEDE',
  'COORDINADOR_PROGRAMA',
] as const

export function puedeRegistrar(role: string): boolean {
  return (ROLES_REGISTRO as readonly string[]).includes(role)
}

export function gestionaSolicitudes(role: string): boolean {
  return (ROLES_BANDEJA as readonly string[]).includes(role)
}

/** Datos para el formulario de la vía interna (backoffice). */
export async function getSolicitudFormData(): Promise<SolicitudFormData | null> {
  const user = await getCurrentUser()
  if (!user) return null

  const supabase = await createClient()

  // Las sedes se filtran por el alcance del usuario (RLS refuerza en el RPC).
  let sedesQuery = supabase.from('sedes').select('id, name').eq('is_active', true).order('name')
  if (user.sedes.length > 0) {
    sedesQuery = sedesQuery.in('id', user.sedes)
  }

  const [sedesRes, programas, territorio] = await Promise.all([
    sedesQuery,
    getProgramasCatalogo(),
    getSedeFormOptions(),
  ])

  return {
    canRegistrar: puedeRegistrar(user.role),
    sedes: (sedesRes.data as unknown as CampoSelect[]) ?? [],
    programas: (programas ?? []).map((p) => ({ id: p.id, name: p.name })),
    territorio,
    consentimientoVersion: CONSENTIMIENTO_VERSION,
  }
}

export interface PublicRegistroData {
  sedes: CampoSelect[]
  programas: CampoSelect[]
  territorio: SedeFormOptions
  consentimientoVersion: string
}

/** Catálogo que el landing público necesita (vía RPC anónimo catalogo_publico). */
export async function getPublicRegistroData(): Promise<PublicRegistroData | null> {
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('catalogo_publico')

  if (error || !data) return null

  const raw = data as unknown as {
    paises: CampoSelect[]
    departamentos: (CampoSelect & { country_id: string })[]
    municipios: (CampoSelect & { departamento_id: string })[]
    barrios: (CampoSelect & { municipio_id: string })[]
    sedes: CampoSelect[]
    programas: CampoSelect[]
  }

  return {
    sedes: raw.sedes ?? [],
    programas: raw.programas ?? [],
    territorio: {
      paises: raw.paises ?? [],
      departamentos: raw.departamentos ?? [],
      municipios: raw.municipios ?? [],
      barrios: raw.barrios ?? [],
    },
    consentimientoVersion: CONSENTIMIENTO_VERSION,
  }
}

export interface BandejaFiltros {
  estado?: SolicitudEstado
  sedeId?: string
}

/**
 * Solicitudes visibles por RLS (coordinadores en su alcance + propias).
 * El alcance territorial lo aplica la propia RLS (sede_id = ANY(usuario_sedes_ids())).
 */
export async function getSolicitudesBandeja(filtros: BandejaFiltros = {}): Promise<SolicitudBandejaRow[]> {
  const supabase = await createClient()

  let query = supabase
    .from('solicitudes')
    .select('*, sedes(name), programas(name), consentimientos(*)')
    .order('created_at', { ascending: false })

  if (filtros.estado) query = query.eq('estado', filtros.estado)
  if (filtros.sedeId) query = query.eq('sede_id', filtros.sedeId)

  const { data } = await query

  return (data as unknown as SolicitudBandejaRow[]) ?? []
}

/** Sedes visibles para el filtro de la bandeja (mismo alcance que RLS). */
export async function getSedesParaBandeja(): Promise<CampoSelect[]> {
  const user = await getCurrentUser()
  if (!user) return []

  const supabase = await createClient()
  let query = supabase.from('sedes').select('id, name').eq('is_active', true).order('name')
  if (user.sedes.length > 0) query = query.in('id', user.sedes)
  const { data } = await query

  return (data as unknown as CampoSelect[]) ?? []
}

/**
 * Registra una solicitud vía el RPC SECURITY DEFINER. La vía (interna vs
 * publica) la determina la base según el rol JWT, no el payload.
 */
export async function registrarSolicitud(
  data: Record<string, unknown>
): Promise<{ ok: boolean; error?: string; id?: string }> {
  const meta = await getRequestMeta()
  const supabase = await createClient()

  const { data: id, error } = await supabase.rpc('registrar_solicitud', {
    p_data: data as unknown as Json,
    p_ip: meta.ip ?? undefined,
    p_user_agent: meta.userAgent ?? undefined,
  })

  if (error) {
    return { ok: false, error: error.message }
  }
  return { ok: true, id: (id as string) ?? undefined }
}

/** Transición de estado (confirmado / rechazado) vía RPC security definer. */
export async function cambiarEstadoSolicitud(opts: {
  solicitudId: string
  nuevoEstado: 'confirmado' | 'rechazado'
  motivo?: string
}): Promise<{ ok: boolean; error?: string }> {
  const meta = await getRequestMeta()
  const supabase = await createClient()

  const { error } = await supabase.rpc('cambiar_estado_solicitud', {
    p_solicitud_id: opts.solicitudId,
    p_nuevo_estado: opts.nuevoEstado,
    p_motivo: opts.motivo ?? undefined,
    p_ip: meta.ip ?? undefined,
    p_user_agent: meta.userAgent ?? undefined,
  })

  if (error) {
    return { ok: false, error: error.message }
  }
  return { ok: true }
}