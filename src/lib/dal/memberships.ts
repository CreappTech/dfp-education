import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import type { Membership, UserRole } from '@/types/database'

export interface PendingCoordinator {
  id: string
  userId: string
  fullName: string
  email: string
}

// --- helpers -----------------------------------------------------------

async function getRequestMeta() {
  const h = await headers()
  return {
    ip: (h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || null) as string | null,
    userAgent: h.get('user-agent') || null,
  }
}

// --- reads --------------------------------------------------------------

/** Read visible memberships for the calling user (RLS-scoped). */
export async function getMemberships(userId?: string): Promise<Membership[]> {
  const supabase = await createClient()
  const query = supabase
    .from('memberships')
    .select('*')
    .order('created_at', { ascending: true })

  if (userId) query.eq('user_id', userId)

  const { data, error } = await query
  if (error) console.error('getMemberships', error)
  return (data as unknown as Membership[]) ?? []
}

/** The calling user's current active context + membership. */
export async function getActiveMembership(): Promise<Membership | null> {
  const supabase = await createClient()

  const { data: ctx, error: ctxErr } = await supabase
    .from('active_context')
    .select('membership_id')
    .single()

  if (ctxErr || !ctx) return null

  const { data, error } = await supabase
    .from('memberships')
    .select('*')
    .eq('id', ctx.membership_id)
    .single()

  if (error) return null
  return data as unknown as Membership
}

// --- mutations (via RPCs) -----------------------------------------------

export async function createMembership(input: {
  userId: string
  role: UserRole
  sedeId?: string | null
  programaId?: string | null
  countryId?: string | null
  isActive?: boolean
  estadoAsignacion?: 'pendiente' | 'asignado'
}) {
  const supabase = await createClient()
  const meta = await getRequestMeta()

  const { data, error } = await supabase.rpc('crear_membresia', {
    p_user_id: input.userId,
    p_role: input.role,
    p_sede_id: input.sedeId ?? undefined,
    p_programa_id: input.programaId ?? undefined,
    p_country_id: input.countryId ?? undefined,
    p_is_active: input.isActive ?? true,
    p_estado_asignacion: input.estadoAsignacion ?? 'asignado',
    p_ip: meta.ip,
    p_user_agent: meta.userAgent ?? undefined,
  })

  return { data, error }
}

export async function editMembership(
  membershipId: string,
  input: {
    role: UserRole
    sedeId?: string | null
    programaId?: string | null
    countryId?: string | null
    isActive?: boolean
    estadoAsignacion?: 'pendiente' | 'asignado'
  },
) {
  const supabase = await createClient()
  const meta = await getRequestMeta()

  const { data, error } = await supabase.rpc('editar_membresia', {
    p_membership_id: membershipId,
    p_role: input.role,
    p_sede_id: input.sedeId ?? undefined,
    p_programa_id: input.programaId ?? undefined,
    p_country_id: input.countryId ?? undefined,
    p_is_active: input.isActive ?? true,
    p_estado_asignacion: input.estadoAsignacion ?? 'asignado',
    p_ip: meta.ip,
    p_user_agent: meta.userAgent ?? undefined,
  })

  return { data, error }
}

export async function revokeMembership(membershipId: string) {
  const supabase = await createClient()
  const meta = await getRequestMeta()

  const { error } = await supabase.rpc('revocar_membresia', {
    p_membership_id: membershipId,
    p_ip: meta.ip,
    p_user_agent: meta.userAgent ?? undefined,
  })

  return { error }
}

export async function selectContext(membershipId: string) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('seleccionar_contexto', {
    p_membership_id: membershipId,
  })
  return { error }
}

export async function getPendingCoordinators(): Promise<PendingCoordinator[]> {
  const supabase = await createClient()

  const { data: pending, error } = await supabase
    .from('memberships')
    .select('id, user_id')
    .eq('role', 'COORDINADOR_PROGRAMA')
    .eq('estado_asignacion', 'pendiente')
    .eq('is_active', true)

  if (error || !pending || pending.length === 0) return []

  // Fetch user details from auth via admin client
  const admin = createAdminClient()
  const { data: authUsers } = await admin.auth.admin.listUsers()

  const userMap = new Map(
    authUsers?.users.map((u) => [
      u.id,
      {
        fullName:
          (u.user_metadata?.full_name as string | undefined) ??
          u.email?.split('@')[0] ??
          'Sin nombre',
        email: u.email ?? '',
      },
    ]) ?? []
  )

  return pending.map((p) => ({
    id: p.id,
    userId: p.user_id,
    fullName: userMap.get(p.user_id)?.fullName ?? 'Sin nombre',
    email: userMap.get(p.user_id)?.email ?? '',
  }))
}

// --- convenience getters used by getCurrentUser --------------------------

/** Names of the scopes referenced by a set of memberships (id -> name). */
export async function getScopeNames(
  memberships: Membership[],
): Promise<Record<string, string>> {
  const supabase = await createClient()
  const labels: Record<string, string> = {}

  const sedeIds = [...new Set(memberships.map((m) => m.sede_id).filter(Boolean))]
  const progIds = [...new Set(memberships.map((m) => m.programa_id).filter(Boolean))]
  const countryIds = [...new Set(memberships.map((m) => m.country_id).filter(Boolean))]

  if (sedeIds.length) {
    const { data } = await supabase
      .from('sedes')
      .select('id, name')
      .in('id', sedeIds as string[])
    data?.forEach((s) => (labels[s.id] = s.name))
  }
  if (progIds.length) {
    const { data } = await supabase
      .from('programas')
      .select('id, name')
      .in('id', progIds as string[])
    data?.forEach((p) => (labels[p.id] = p.name))
  }
  if (countryIds.length) {
    const { data } = await supabase
      .from('countries')
      .select('id, name')
      .in('id', countryIds as string[])
    data?.forEach((c) => (labels[c.id] = c.name))
  }

  return labels
}

export async function getCtxIds(): Promise<{
  sedeId: string | null
  programaId: string | null
  countryId: string | null
} | null> {
  const supabase = await createClient()

  const [sede, prog, country] = await Promise.all([
    supabase.rpc('ctx_sede_id'),
    supabase.rpc('ctx_programa_id'),
    supabase.rpc('ctx_country_id'),
  ])

  return {
    sedeId: sede.data ?? null,
    programaId: prog.data ?? null,
    countryId: country.data ?? null,
  }
}