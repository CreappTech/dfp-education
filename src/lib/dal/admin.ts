import { createAdminClient } from '@/lib/supabase/admin'
import type { Profile, UserRole } from '@/types/database'

export interface AdminUser {
  id: string
  email: string | null
  fullName: string
  createdAt: string
  lastSignInAt: string | null
}

export interface UserFilters {
  search?: string
  sedeId?: string | null
  programaId?: string | null
  countryId?: string | null
  onlyActive?: boolean
}

/** Create a user by email + password and ensure their profile row exists (service_role). */
export async function adminCreateUser(email: string, fullName: string, password: string) {
  const supabase = createAdminClient()

  const { data: created, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  })

  if (error || !created.user) {
    return { userId: null, error }
  }

  const { error: profileError } = await supabase.from('perfiles').upsert(
    {
      id: created.user.id,
      full_name: fullName,
      role: 'TUTOR_GRUPO' as UserRole,
    },
    { onConflict: 'id' }
  )

  if (profileError) {
    return { userId: null, error: profileError }
  }

  return { userId: created.user.id, error: null }
}

/** List auth users (service_role) for the user management screen. */
export async function adminListUsers(filters?: UserFilters): Promise<AdminUser[]> {
  const supabase = createAdminClient()

  const { data, error } = await supabase.auth.admin.listUsers()
  if (error || !data?.users) return []

  let users = data.users.map((u) => ({
    id: u.id,
    email: u.email ?? null,
    fullName:
      (u.user_metadata?.full_name as string | undefined) ??
      u.email?.split('@')[0] ??
      'Usuario',
    createdAt: u.created_at,
    lastSignInAt: u.last_sign_in_at ?? null,
  }))

  if (filters?.search) {
    const term = filters.search.toLowerCase()
    users = users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(term) ||
        (u.email ?? '').toLowerCase().includes(term)
    )
  }

  return users
}

/** Toggle a profile's active flag (soft disable). */
export async function adminSetProfileActive(userId: string, isActive: boolean) {
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('perfiles')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select('*')
    .single()

  return { profile: data as unknown as Profile | null, error }
}

/** Update a user's full name (Auth metadata + perfil) and optional password (service_role). */
export async function adminUpdateProfile(
  userId: string,
  fullName: string,
  password?: string | null
) {
  const supabase = createAdminClient()

  const attributes: { user_metadata: { full_name: string }; password?: string } = {
    user_metadata: { full_name: fullName },
  }
  if (password) attributes.password = password

  const { error: authError } = await supabase.auth.admin.updateUserById(userId, attributes)
  if (authError) return { error: authError }

  const { error: profileError } = await supabase
    .from('perfiles')
    .update({ full_name: fullName, updated_at: new Date().toISOString() })
    .eq('id', userId)

  if (profileError) return { error: profileError }

  return { error: null }
}

/** Delete an auth user and their profile (service_role). */
export async function adminDeleteUser(userId: string) {
  const supabase = createAdminClient()

  // Delete auth user
  try {
    // supabase-js admin deletes user via auth.admin.deleteUser
    // if not available, this will surface an error from the SDK.
    // Remove profile row as well.
    const { error: delErr } = await supabase.auth.admin.deleteUser(userId)
    if (delErr) return { error: delErr }
  } catch (e) {
    return { error: e as any }
  }

  // Also remove perfil row to avoid orphaned profiles
  try {
    const { error: profileErr } = await supabase.from('perfiles').delete().eq('id', userId)
    if (profileErr) return { error: profileErr }
  } catch (e) {
    return { error: e as any }
  }

  return { error: null }
}