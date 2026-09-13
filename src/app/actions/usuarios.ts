"use server"

import { z } from "zod"
import { refresh } from "next/cache"
import { headers } from "next/headers"
import { getCurrentUser } from "@/lib/dal"
import { createClient } from "@/lib/supabase/server"
import {
  createMembership,
  editMembership,
  revokeMembership,
  selectContext,
} from "@/lib/dal/memberships"
import { adminCreateUser, adminUpdateProfile, adminDeleteUser } from "@/lib/dal/admin"
import { hasFullAccess, type UserRole } from "@/types/database"

const roleEnum = z.enum([
  "SUPER_ADMIN",
  "COORDINADOR_GENERAL",
  "COORDINADOR_PAIS",
  "COORDINADOR_SEDE",
  "TUTOR_GRUPO",
  "COORDINADOR_PROGRAMA",
])

const uuid = z.string().uuid().nullable().optional()

function validateRoleScope(input: {
  role: UserRole
  sedeId?: string | null
  programaId?: string | null
  countryId?: string | null
}): string | null {
  const { role, sedeId, programaId, countryId } = input
  if (role === "SUPER_ADMIN" || role === "COORDINADOR_GENERAL") {
    if (sedeId || programaId || countryId)
      return "El Super Administrador / Coordinador General no requiere sede, programa ni país."
    return null
  }
  if (role === "COORDINADOR_PAIS") {
    if (!countryId) return "El país es obligatorio para Coordinador de País."
    return null
  }
  if (role === "COORDINADOR_SEDE") {
    if (!sedeId) return "La sede es obligatoria para Coordinador de Sede."
    return null
  }
  if (role === "COORDINADOR_PROGRAMA") {
    if (countryId) return "El Coordinador de Programa no puede tener país."
    return null
  }
  if (role === "TUTOR_GRUPO") {
    if (countryId) return "El Tutor de Grupo no puede tener país."
    if (!sedeId) return "La sede es obligatoria para Tutor de Grupo."
    return null
  }
  return null
}

export interface ActionState {
  ok: boolean
  error?: string
  membershipId?: string
}

// --- guards ---------------------------------------------------------------

async function requireUser(): Promise<ActionState | null> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Sesión inválida." }
  return null
}

async function requireCoordinadorGeneral(): Promise<ActionState | null> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Sesión inválida." }
  if (!hasFullAccess(user.role)) {
    const supabase = await createClient()
    const h = await headers()
    const ip = (h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null) as string | null
    const userAgent = h.get("user-agent") || null
    await supabase.rpc("log_audit", {
      p_action: "user.create.unauthorized",
      p_entity: "user",
      p_ip: ip,
      p_user_agent: userAgent ?? undefined,
    })
    return { ok: false, error: "Permiso denegado: se requiere Coordinador General o Super Administrador." }
  }
  return null
}

// --- actions ---------------------------------------------------------------

export async function createUserAction(input: {
  email: string
  fullName: string
  password: string
  role: UserRole
  sedeId?: string | null
  programaId?: string | null
  countryId?: string | null
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({
      email: z.email({ message: "Correo inválido." }),
      fullName: z.string().min(2).max(120, { message: "Nombre inválido." }),
      password: z.string().min(8, { message: "La contraseña debe tener al menos 8 caracteres." }),
      role: roleEnum,
      sedeId: uuid,
      programaId: uuid,
      countryId: uuid,
    })
    .safeParse(input)

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }
  }

  const { email, fullName, password, role, sedeId, programaId, countryId } = parsed.data

  const scopeError = validateRoleScope({ role, sedeId, programaId, countryId })
  if (scopeError) return { ok: false, error: scopeError }
  // COORDINADOR_PROGRAMA: sede y programa son opcionales (pendiente de asignación)

  let userId: string
  try {
    const res = await adminCreateUser(email, fullName, password)
    if (res.error || !res.userId) {
      return { ok: false, error: res.error?.message ?? "No se pudo crear el usuario." }
    }
    userId = res.userId
  } catch (e) {
    console.error("adminCreateUser failed:", e)
    return { ok: false, error: "No se pudo crear el usuario (revisa SUPABASE_SERVICE_ROLE_KEY)." }
  }

  const membership = await createMembership({
    userId,
    role,
    sedeId,
    programaId,
    countryId,
    isActive: true,
    estadoAsignacion: role === "COORDINADOR_PROGRAMA" && !programaId ? "pendiente" : "asignado",
  })

  if (membership.error) {
    console.error("createMembership on create failed:", membership.error)
    // Cleanup: delete the created auth user and perfil to avoid orphaned users
    try {
      await adminDeleteUser(userId)
    } catch (e) {
      console.error("adminDeleteUser cleanup failed:", e)
    }
    return { ok: false, error: "No se pudo asignar el rol inicial; usuario no creado." }
  }

  refresh()
  return { ok: true, membershipId: membership.data ?? undefined }
}

export async function assignMembershipAction(input: {
  userId: string
  role: UserRole
  sedeId?: string | null
  programaId?: string | null
  countryId?: string | null
  isActive?: boolean
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({
      userId: z.string().uuid(),
      role: roleEnum,
      sedeId: uuid,
      programaId: uuid,
      countryId: uuid,
      isActive: z.boolean().optional().default(true),
    })
    .safeParse(input)

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }
  }

  const { userId, role, sedeId, programaId, countryId, isActive } = parsed.data

  const scopeError = validateRoleScope({ role, sedeId, programaId, countryId })
  if (scopeError) return { ok: false, error: scopeError }

  const res = await createMembership({ userId, role, sedeId, programaId, countryId, isActive })
  if (res.error) {
    const detail = (res.error as { message?: string }).message
    console.error("assignMembership failed:", res.error)
    return { ok: false, error: detail ?? "No se pudo asignar la membresía." }
  }

  refresh()
  return { ok: true, membershipId: res.data ?? undefined }
}

export async function editMembershipAction(input: {
  membershipId: string
  role: UserRole
  sedeId?: string | null
  programaId?: string | null
  countryId?: string | null
  isActive?: boolean
  userId?: string
  fullName?: string
  password?: string | null
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({
      membershipId: z.string().uuid(),
      role: roleEnum,
      sedeId: uuid,
      programaId: uuid,
      countryId: uuid,
      isActive: z.boolean().optional().default(true),
      userId: z.string().uuid().optional(),
      fullName: z.string().min(2).max(120).optional(),
      password: z.string().min(8).nullable().optional(),
    })
    .safeParse(input)

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }
  }

  const { membershipId, role, sedeId, programaId, countryId, isActive, userId, fullName, password } =
    parsed.data

  const scopeError = validateRoleScope({ role, sedeId, programaId, countryId })
  if (scopeError) return { ok: false, error: scopeError }
  // COORDINADOR_PROGRAMA: sede y programa son opcionales (pendiente de asignación)

  if (userId && fullName) {
    const profile = await adminUpdateProfile(userId, fullName, password)
    if (profile.error) {
      console.error("adminUpdateProfile failed:", profile.error)
      return { ok: false, error: "No se pudo actualizar los datos del usuario." }
    }
  }

  const res = await editMembership(membershipId, {
    role,
    sedeId,
    programaId,
    countryId,
    isActive,
    estadoAsignacion: role === "COORDINADOR_PROGRAMA" && !programaId ? "pendiente" : "asignado",
  })
  if (res.error) {
    const detail = (res.error as { message?: string }).message
    console.error("editMembership failed:", res.error)
    return { ok: false, error: detail ?? "No se pudo actualizar la membresía." }
  }

  refresh()
  return { ok: true }
}

export async function revokeMembershipAction(input: {
  membershipId: string
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z.object({ membershipId: z.string().uuid() }).safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Datos inválidos." }
  }

  const res = await revokeMembership(parsed.data.membershipId)
  if (res.error) {
    const detail = (res.error as { message?: string }).message
    console.error("revokeMembership failed:", res.error)
    return { ok: false, error: detail ?? "No se pudo revocar la membresía." }
  }

  refresh()
  return { ok: true }
}

/** Change the caller's active context (own memberships only). */
export async function selectContextAction(input: {
  membershipId: string
}): Promise<ActionState> {
  const guard = await requireUser()
  if (guard) return guard

  const parsed = z.object({ membershipId: z.string().uuid() }).safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Datos inválidos." }
  }

  const res = await selectContext(parsed.data.membershipId)
  if (res.error) {
    const detail = (res.error as { message?: string }).message
    console.error("selectContext failed:", res.error)
    return { ok: false, error: detail ?? "No se pudo cambiar el contexto." }
  }

  refresh()
  return { ok: true }
}