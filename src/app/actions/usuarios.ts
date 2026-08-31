"use server"

import { z } from "zod"
import { refresh } from "next/cache"
import { getCurrentUser } from "@/lib/dal"
import {
  createMembership,
  editMembership,
  revokeMembership,
  selectContext,
} from "@/lib/dal/memberships"
import { adminCreateUser, adminUpdateProfile } from "@/lib/dal/admin"
import type { UserRole } from "@/types/database"

const roleEnum = z.enum([
  "COORDINADOR_GENERAL",
  "COORDINADOR_PAIS",
  "COORDINADOR_SEDE",
  "TUTOR_GRUPO",
  "COORDINADOR_PROGRAMA",
  "OFICIAL_DATOS",
  "PSICOSOCIAL",
])

const uuid = z.string().uuid().nullable().optional()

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
  if (user.role !== "COORDINADOR_GENERAL") {
    return { ok: false, error: "Permiso denegado: se requiere Coordinador General." }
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

  if (role !== "COORDINADOR_GENERAL" && !sedeId) {
    return { ok: false, error: "La sede es obligatoria para este rol." }
  }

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
  })

  if (membership.error) {
    console.error("createMembership on create failed:", membership.error)
    return { ok: true, error: "Usuario creado, pero no se pudo asignar el rol inicial." }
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

  if (role !== "COORDINADOR_GENERAL" && !sedeId) {
    return { ok: false, error: "La sede es obligatoria para este rol." }
  }

  if (userId && fullName) {
    const profile = await adminUpdateProfile(userId, fullName, password)
    if (profile.error) {
      console.error("adminUpdateProfile failed:", profile.error)
      return { ok: false, error: "No se pudo actualizar los datos del usuario." }
    }
  }

  const res = await editMembership(membershipId, { role, sedeId, programaId, countryId, isActive })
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