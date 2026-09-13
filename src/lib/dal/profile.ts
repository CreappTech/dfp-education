import { createClient } from '@/lib/supabase/server'
import type { Country, DashboardUser, Membership, Profile, Sede, UserRole } from '@/types/database'
import { hasFullAccess } from '@/types/database'
import { getActiveMembership, getCtxIds } from '@/lib/dal/memberships'

export interface PerfilDireccion {
  country: string | null
  departamento: string | null
  ciudad: string | null
  sede: string | null
  programa: string | null
}

export interface PerfilData {
  id: string
  fullName: string
  role: UserRole
  email: string
  phone: string | null
  bio: string | null
  address: PerfilDireccion
}

export async function getCurrentUser(): Promise<DashboardUser | null> {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return null
  }

  // Fetch profile
  const { data: initialProfile, error: profileError } = await supabase
    .from('perfiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  let profile = initialProfile

  // Auto-create profile if it doesn't exist (first login). Role is never
  // taken from user_metadata (user-editable). New profiles are always created
  // as TUTOR_GRUPO; elevated roles are assigned by an admin through
  // memberships (privileged flow), not by self-registration.
  if (profileError || !profile) {
    const fullName =
      user.user_metadata?.full_name || user.email?.split('@')[0] || 'Usuario'
    const { data: newProfile, error: insertError } = await supabase
      .from('perfiles')
      .insert({
        id: user.id,
        full_name: fullName,
        role: 'TUTOR_GRUPO',
      })
      .select()
      .single()

    if (insertError || !newProfile) {
      console.error('Failed to create profile:', insertError)
      return null
    }

    profile = newProfile
  }

  const typedProfile = profile as unknown as Profile

  // Multi-role: memberships + active context
  const { data: memberships } = await supabase
    .from('memberships')
    .select('*')
    .eq('user_id', user.id)

  const membershipRows = (memberships as unknown as Membership[]) ?? []

  let active = await getActiveMembership()

  // Auto-select the first active membership when the user has none: a newly
  // invited/assigned user would otherwise fall back to the legacy
  // profile.role (or user_role() = NULL, breaking RLS) until they manually
  // pick a context.
  if (!active) {
    const firstActive = membershipRows.find((m) => m.is_active) ?? null
    if (firstActive) {
      const { error: selErr } = await supabase.rpc('seleccionar_contexto', {
        p_membership_id: firstActive.id,
      })
      if (selErr) {
        console.error('Auto-select active context failed:', selErr)
      } else {
        active = await getActiveMembership()
      }
    }
  }

  const ctxIds = active
    ? {
        sedeId: active.sede_id,
        programaId: active.programa_id,
        countryId: active.country_id,
      }
    : await getCtxIds()

  const role: UserRole = active?.role ?? typedProfile.role

  // Check if user is pending assignment (COORDINADOR_PROGRAMA without programa assigned)
  const isPendingAssignment = active?.estado_asignacion === 'pendiente'

  // Territory of the active context (backwards-compatible shapes)
  let sedes: string[] = []
  let paises: string[] = []

  if (ctxIds?.sedeId) sedes = [ctxIds.sedeId]
  if (ctxIds?.countryId) paises = [ctxIds.countryId]

  // Roles de acceso total sin sede ven todas las sedes
  if (hasFullAccess(role) && sedes.length === 0) {
    const { data: allSedes } = await supabase
      .from('sedes')
      .select('id')
      .eq('is_active', true)

    if (allSedes) {
      sedes = allSedes.map((s: { id: string }) => s.id)
    }
  }

  return {
    id: user.id,
    fullName: typedProfile.full_name,
    role,
    email: user.email || '',
    sedes,
    paises,
    memberships: membershipRows,
    activeMembershipId: active?.id ?? null,
    sedeId: ctxIds?.sedeId ?? null,
    programaId: ctxIds?.programaId ?? null,
    countryId: ctxIds?.countryId ?? null,
    isPendingAssignment,
  }
}

export async function getPerfilData(): Promise<PerfilData | null> {
  const user = await getCurrentUser()
  if (!user) return null

  const supabase = await createClient()

  // Ficha editable propia, siempre el usuario en sesión (RLS: perfiles_select_own)
  const { data: perfil } = await supabase
    .from('perfiles')
    .select('phone, bio')
    .eq('id', user.id)
    .single()

  const address: PerfilDireccion = {
    country: null,
    departamento: null,
    ciudad: null,
    sede: null,
    programa: null,
  }

  // Dirección del contexto activo (membresía): sede → ciudad → departamento → país
  if (user.sedeId) {
    const { data: sede } = await supabase
      .from('sedes')
      .select('name, municipio_id')
      .eq('id', user.sedeId)
      .single()

    if (sede) {
      address.sede = sede.name
      if (sede.municipio_id) {
        const { data: municipio } = await supabase
          .from('municipios')
          .select('name, departamento_id')
          .eq('id', sede.municipio_id)
          .single()

        if (municipio) {
          address.ciudad = municipio.name
          if (municipio.departamento_id) {
            const { data: departamento } = await supabase
              .from('departamentos')
              .select('name, country_id')
              .eq('id', municipio.departamento_id)
              .single()

            if (departamento) {
              address.departamento = departamento.name
              if (departamento.country_id) {
                const { data: pais } = await supabase
                  .from('countries')
                  .select('name')
                  .eq('id', departamento.country_id)
                  .single()
                if (pais) address.country = pais.name
              }
            }
          }
        }
      }
    }
  }

  // Sin sede, caemos al país del contexto activo
  if (!address.country && user.countryId) {
    const { data: pais } = await supabase
      .from('countries')
      .select('name')
      .eq('id', user.countryId)
      .single()
    if (pais) address.country = pais.name
  }

  if (user.programaId) {
    const { data: programa } = await supabase
      .from('programas')
      .select('name')
      .eq('id', user.programaId)
      .single()
    if (programa) address.programa = programa.name
  }

  return {
    id: user.id,
    fullName: user.fullName,
    role: user.role,
    email: user.email,
    phone: perfil?.phone ?? null,
    bio: perfil?.bio ?? null,
    address,
  }
}

export async function getSedesByIds(ids: string[]): Promise<Sede[]> {
  if (ids.length === 0) return []

  const supabase = await createClient()
  const { data } = await supabase
    .from('sedes')
    .select('*')
    .in('id', ids)
    .eq('is_active', true)

  return (data as unknown as Sede[]) || []
}

export async function getPaisesByIds(ids: string[]): Promise<Country[]> {
  if (ids.length === 0) return []

  const supabase = await createClient()
  const { data } = await supabase
    .from('countries')
    .select('*')
    .in('id', ids)

  return (data as unknown as Country[]) || []
}