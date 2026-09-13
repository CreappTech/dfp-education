import { redirect } from "next/navigation"
import { getCurrentUser, getMemberships } from "@/lib/dal"
import { adminListUsers, type AdminUser } from "@/lib/dal/admin"
import { createClient } from "@/lib/supabase/server"
import { hasFullAccess, type Membership } from "@/types/database"
import { UsuariosContent } from "@/components/usuarios/usuarios-content"

export interface ScopeOption {
  id: string
  name: string
}

async function getScopeOptions() {
  const supabase = await createClient()

  const [sedes, programas, countries] = await Promise.all([
    supabase.from("sedes").select("id, name").eq("is_active", true),
    supabase.from("programas").select("id, name").eq("is_active", true),
    supabase.from("countries").select("id, name"),
  ])

  return {
    sedes: (sedes.data ?? []) as ScopeOption[],
    programas: (programas.data ?? []) as ScopeOption[],
    countries: (countries.data ?? []) as ScopeOption[],
  }
}

export default async function UsuariosPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  if (!hasFullAccess(user.role)) redirect("/dashboard")

  let users: AdminUser[] = []
  let loadError: string | null = null
  try {
    users = await adminListUsers()
  } catch (e) {
    console.error("adminListUsers failed:", e)
    loadError =
      "No se pudo cargar la lista de usuarios. Asegúrate de configurar SUPABASE_SERVICE_ROLE_KEY."
  }

  const memberships = await getMemberships()
  const scopeOptions = await getScopeOptions()

  const membershipsByUser = memberships.reduce<Record<string, Membership[]>>(
    (acc, m) => {
      ;(acc[m.user_id] ??= []).push(m)
      return acc
    },
    {}
  )

  return (
    <UsuariosContent
      users={users}
      membershipsByUser={membershipsByUser}
      scopeOptions={scopeOptions}
      loadError={loadError}
      currentUserId={user.id}
    />
  )
}