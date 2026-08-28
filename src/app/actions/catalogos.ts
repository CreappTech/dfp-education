"use server"

import { z } from "zod"
import { refresh } from "next/cache"
import { getCurrentUser } from "@/lib/dal"
import { getRequestMeta } from "@/lib/dal/catalogos"
import * as cat from "@/lib/dal/catalogos"

export interface ActionState {
  ok: boolean
  error?: string
}

async function requireCoordinadorGeneral(): Promise<ActionState | null> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Sesión inválida." }
  if (user.role !== "COORDINADOR_GENERAL") {
    return { ok: false, error: "Permiso denegado: se requiere Coordinador General." }
  }
  return null
}

const nameSchema = z.string().trim().min(2).max(120, { message: "Nombre inválido." })
const codeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2,3}$/, { message: "Código inválido (2-3 letras)." })
const uuid = z.string().uuid()

function friendlyError(res: { error: { message?: string; code?: string } | null }, entity: string): string {
  if (res.error) {
    if (res.error.code === "23505") return `Ya existe un ${entity} con ese nombre.`
    if (res.error.code === "23503")
      return `No se puede eliminar: tiene registros asociados (${entity}).`
    if (res.error.message) return res.error.message
  }
  return `No se pudo completar la operación sobre el catálogo.`
}

const isActiveSchema = z.boolean().optional().default(true)

// --- países ------------------------------------------------------------

export async function createPaisAction(input: {
  name: string
  code: string
  isActive?: boolean
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({ name: nameSchema, code: codeSchema, isActive: isActiveSchema })
    .safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }

  const res = await cat.createPais(parsed.data, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "país") }

  refresh()
  return { ok: true }
}

export async function updatePaisAction(input: {
  id: string
  name: string
  code: string
  isActive?: boolean
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({ id: uuid, name: nameSchema, code: codeSchema, isActive: isActiveSchema })
    .safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }

  const res = await cat.updatePais(parsed.data.id, parsed.data, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "país") }

  refresh()
  return { ok: true }
}

export async function setPaisActiveAction(input: { id: string; isActive: boolean }): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z.object({ id: uuid, isActive: z.boolean() }).safeParse(input)
  if (!parsed.success) return { ok: false, error: "Datos inválidos." }

  const res = await cat.setPaisActive(parsed.data.id, parsed.data.isActive, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "país") }

  refresh()
  return { ok: true }
}

// --- departamentos -------------------------------------------------------

export async function createDepartamentoAction(input: {
  countryId: string
  name: string
  code?: string | null
  isActive?: boolean
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({
      countryId: uuid,
      name: nameSchema,
      code: z.string().trim().max(16).nullable().optional(),
      isActive: isActiveSchema,
    })
    .safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }

  const res = await cat.createDepartamento(parsed.data, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "departamento") }

  refresh()
  return { ok: true }
}

export async function updateDepartamentoAction(input: {
  id: string
  name: string
  code?: string | null
  isActive?: boolean
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({
      id: uuid,
      name: nameSchema,
      code: z.string().trim().max(16).nullable().optional(),
      isActive: isActiveSchema,
    })
    .safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }

  const res = await cat.updateDepartamento(parsed.data.id, parsed.data, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "departamento") }

  refresh()
  return { ok: true }
}

export async function setDepartamentoActiveAction(input: { id: string; isActive: boolean }): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z.object({ id: uuid, isActive: z.boolean() }).safeParse(input)
  if (!parsed.success) return { ok: false, error: "Datos inválidos." }

  const res = await cat.setDepartamentoActive(parsed.data.id, parsed.data.isActive, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "departamento") }

  refresh()
  return { ok: true }
}

// --- municipios -----------------------------------------------------------

export async function createMunicipioAction(input: {
  departamentoId: string
  name: string
  isActive?: boolean
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({ departamentoId: uuid, name: nameSchema, isActive: isActiveSchema })
    .safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }

  const res = await cat.createMunicipio(parsed.data, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "municipio") }

  refresh()
  return { ok: true }
}

export async function updateMunicipioAction(input: { id: string; name: string; isActive?: boolean }): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({ id: uuid, name: nameSchema, isActive: isActiveSchema })
    .safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }

  const res = await cat.updateMunicipio(
    parsed.data.id,
    { name: parsed.data.name, isActive: parsed.data.isActive },
    await getRequestMeta(),
  )
  if (res.error) return { ok: false, error: friendlyError(res, "municipio") }

  refresh()
  return { ok: true }
}

export async function setMunicipioActiveAction(input: { id: string; isActive: boolean }): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z.object({ id: uuid, isActive: z.boolean() }).safeParse(input)
  if (!parsed.success) return { ok: false, error: "Datos inválidos." }

  const res = await cat.setMunicipioActive(parsed.data.id, parsed.data.isActive, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "municipio") }

  refresh()
  return { ok: true }
}

// --- barrios --------------------------------------------------------------

export async function createBarrioAction(input: {
  municipioId: string
  name: string
  isActive?: boolean
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({ municipioId: uuid, name: nameSchema, isActive: isActiveSchema })
    .safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }

  const res = await cat.createBarrio(parsed.data, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "barrio") }

  refresh()
  return { ok: true }
}

export async function updateBarrioAction(input: { id: string; name: string; isActive?: boolean }): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({ id: uuid, name: nameSchema, isActive: isActiveSchema })
    .safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }

  const res = await cat.updateBarrio(
    parsed.data.id,
    { name: parsed.data.name, isActive: parsed.data.isActive },
    await getRequestMeta(),
  )
  if (res.error) return { ok: false, error: friendlyError(res, "barrio") }

  refresh()
  return { ok: true }
}

export async function setBarrioActiveAction(input: { id: string; isActive: boolean }): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z.object({ id: uuid, isActive: z.boolean() }).safeParse(input)
  if (!parsed.success) return { ok: false, error: "Datos inválidos." }

  const res = await cat.setBarrioActive(parsed.data.id, parsed.data.isActive, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "barrio") }

  refresh()
  return { ok: true }
}

// --- sedes ----------------------------------------------------------------

export async function createSedeAction(input: {
  name: string
  municipioId: string
  barrioId?: string | null
  address?: string | null
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({
      name: nameSchema,
      municipioId: uuid,
      barrioId: uuid.nullable().optional(),
      address: z.string().trim().max(255).nullable().optional(),
    })
    .safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }

  const res = await cat.createSede(parsed.data, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "sede") }

  refresh()
  return { ok: true }
}

export async function updateSedeAction(input: {
  id: string
  name: string
  municipioId: string
  barrioId?: string | null
  address?: string | null
  isActive?: boolean
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({
      id: uuid,
      name: nameSchema,
      municipioId: uuid,
      barrioId: uuid.nullable().optional(),
      address: z.string().trim().max(255).nullable().optional(),
      isActive: z.boolean().optional().default(true),
    })
    .safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }

  const res = await cat.updateSede(parsed.data.id, parsed.data, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "sede") }

  refresh()
  return { ok: true }
}

export async function setSedeActiveAction(input: { id: string; isActive: boolean }): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z.object({ id: uuid, isActive: z.boolean() }).safeParse(input)
  if (!parsed.success) return { ok: false, error: "Datos inválidos." }

  const res = await cat.setSedeActive(parsed.data.id, parsed.data.isActive, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "sede") }

  refresh()
  return { ok: true }
}

// --- programas ---------------------------------------------------------------

export async function createProgramaAction(input: {
  name: string
  description?: string | null
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({ name: nameSchema, description: z.string().trim().max(500).nullable().optional() })
    .safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }

  const res = await cat.createPrograma(parsed.data, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "programa") }

  refresh()
  return { ok: true }
}

export async function updateProgramaAction(input: {
  id: string
  name: string
  description?: string | null
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z
    .object({ id: uuid, name: nameSchema, description: z.string().trim().max(500).nullable().optional() })
    .safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }

  const res = await cat.updatePrograma(parsed.data.id, parsed.data, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "programa") }

  refresh()
  return { ok: true }
}

export async function setProgramaActiveAction(input: {
  id: string
  isActive: boolean
}): Promise<ActionState> {
  const guard = await requireCoordinadorGeneral()
  if (guard) return guard

  const parsed = z.object({ id: uuid, isActive: z.boolean() }).safeParse(input)
  if (!parsed.success) return { ok: false, error: "Datos inválidos." }

  const res = await cat.setProgramaActive(parsed.data.id, parsed.data.isActive, await getRequestMeta())
  if (res.error) return { ok: false, error: friendlyError(res, "programa") }

  refresh()
  return { ok: true }
}