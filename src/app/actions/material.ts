"use server"

import { z } from "zod"
import { refresh } from "next/cache"
import { getCurrentUser } from "@/lib/dal"
import {
  crearModulo,
  crearMaterial,
  solicitarMaterial,
  recibirMaterial,
  registrarDistribucion,
} from "@/lib/dal"
import {
  crearModuloSchema,
  crearMaterialSchema,
  solicitarMaterialSchema,
  recibirMaterialSchema,
  registrarDistribucionSchema,
} from "@/lib/validation/material"

export interface MaterialActionState {
  ok: boolean
  error?: string
  data?: string | number | unknown
}

const ROLES_MODULO = ["SUPER_ADMIN", "COORDINADOR_GENERAL", "COORDINADOR_PROGRAMA"] as const
const ROLES_INVENTARIO = [
  "SUPER_ADMIN",
  "COORDINADOR_GENERAL",
  "COORDINADOR_PROGRAMA",
  "COORDINADOR_PAIS",
  "COORDINADOR_SEDE",
] as const

type Parsed<T> = { data: T } | { error: string }

function parse<T>(schema: z.ZodType<T>, input: unknown): Parsed<T> {
  const res = schema.safeParse(input)
  if (!res.success) return { error: res.error.issues[0]?.message ?? "Datos inválidos." }
  return { data: res.data }
}

interface GuardOk {
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>
}
type Guard = GuardOk | { error: string }

function guardRoles(
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>,
  roles: readonly string[],
): boolean {
  return roles.includes(user.role as string)
}

async function guardModulo(): Promise<Guard> {
  const user = await getCurrentUser()
  if (!user) return { error: "Sesión inválida." }
  if (!guardRoles(user, ROLES_MODULO)) {
    return { error: "Permiso denegado: se requiere rol de coordinador de programa." }
  }
  return { user }
}

async function guardInventario(): Promise<Guard> {
  const user = await getCurrentUser()
  if (!user) return { error: "Sesión inválida." }
  if (!guardRoles(user, ROLES_INVENTARIO)) {
    return { error: "Permiso denegado: se requiere rol de coordinador." }
  }
  return { user }
}

async function guardTutor(): Promise<Guard> {
  const user = await getCurrentUser()
  if (!user) return { error: "Sesión inválida." }
  if (user.role !== "TUTOR_GRUPO") return { error: "Permiso denegado: se requiere rol de tutor de grupo." }
  return { user }
}

// --- acciones ---------------------------------------------------------------

export async function crearModuloAction(input: unknown): Promise<MaterialActionState> {
  const guard = await guardModulo()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(crearModuloSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  if (guard.user.role === "COORDINADOR_PROGRAMA" && parsed.data.programaId !== guard.user.programaId) {
    return { ok: false, error: "Solo puedes crear módulos en tu programa asignado." }
  }
  const res = await crearModulo({ ...parsed.data, actorId: guard.user.id })
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true, data: res.data as string | undefined }
}

export async function crearMaterialAction(input: unknown): Promise<MaterialActionState> {
  const guard = await guardModulo()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(crearMaterialSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await crearMaterial({ ...parsed.data, actorId: guard.user.id })
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true, data: res.data as string | undefined }
}

export async function solicitarMaterialAction(input: unknown): Promise<MaterialActionState> {
  const guard = await guardInventario()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(solicitarMaterialSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await solicitarMaterial({ ...parsed.data, actorId: guard.user.id })
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true, data: res.data as string | undefined }
}

export async function recibirMaterialAction(input: unknown): Promise<MaterialActionState> {
  const guard = await guardInventario()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(recibirMaterialSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await recibirMaterial(parsed.data)
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true, data: res.data as string | undefined }
}

export async function registrarDistribucionAction(input: unknown): Promise<MaterialActionState> {
  const guard = await guardTutor()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(registrarDistribucionSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await registrarDistribucion({ ...parsed.data, actorId: guard.user.id })
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true }
}