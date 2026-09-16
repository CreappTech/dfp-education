"use server"

import { z } from "zod"
import { refresh } from "next/cache"
import { getCurrentUser } from "@/lib/dal"
import {
  crearGrupo,
  asignarAlumnoAGrupo,
  retirarAlumnoDeGrupo,
  asignarTutor,
  finalizarAsignacion,
  crearCicloRotacion,
  previsualizarRotacion,
  confirmarRotacion,
  registrarReemplazo,
  abrirSesionDelDia,
  marcarAsistencia,
  cerrarGrupo,
  eliminarGrupo,
  agregarSedePrograma,
  quitarSedePrograma,
} from "@/lib/dal"
import { hasFullAccess } from "@/types/database"
import {
  crearGrupoSchema,
  asignarAlumnoSchema,
  retirarAlumnoSchema,
  crearCicloRotacionSchema,
  previsualizarRotacionSchema,
  confirmarRotacionSchema,
  registrarReemplazoSchema,
  abrirSesionDelDiaSchema,
  marcarAsistenciaSchema,
  asignarTutorSchema,
  finalizarAsignacionSchema,
  eliminarGrupoSchema,
} from "@/lib/validation/grupos"
import type { PropuestaRotacion } from "@/types/database"

export interface GrupoActionState {
  ok: boolean
  error?: string
  data?: string | number | PropuestaRotacion[]
}

const ROLES_COORDINADOR = ["SUPER_ADMIN", "COORDINADOR_GENERAL", "COORDINADOR_PROGRAMA"] as const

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

async function guardCoordinador(): Promise<Guard> {
  const user = await getCurrentUser()
  if (!user) return { error: "Sesión inválida." }
  if (!ROLES_COORDINADOR.includes(user.role as (typeof ROLES_COORDINADOR)[number])) {
    return { error: "Permiso denegado: se requiere rol de coordinador de programa." }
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

export async function crearGrupoAction(input: unknown): Promise<GrupoActionState> {
  const guard = await guardCoordinador()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(crearGrupoSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await crearGrupo({ ...parsed.data, actorId: guard.user.id })
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true, data: res.data as string | undefined }
}

export async function asignarAlumnoAGrupoAction(input: unknown): Promise<GrupoActionState> {
  const guard = await guardCoordinador()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(asignarAlumnoSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await asignarAlumnoAGrupo({ ...parsed.data, actorId: guard.user.id })
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true, data: res.data as string | undefined }
}

export async function retirarAlumnoDeGrupoAction(input: unknown): Promise<GrupoActionState> {
  const guard = await guardCoordinador()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(retirarAlumnoSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await retirarAlumnoDeGrupo(parsed.data)
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true, data: res.data as string | undefined }
}

export async function crearCicloRotacionAction(input: unknown): Promise<GrupoActionState> {
  const guard = await guardCoordinador()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(crearCicloRotacionSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await crearCicloRotacion({ ...parsed.data, actorId: guard.user.id })
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true, data: res.data as string | undefined }
}

export async function asignarTutorAGrupoAction(input: unknown): Promise<GrupoActionState> {
  const guard = await guardCoordinador()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(asignarTutorSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await asignarTutor({ ...parsed.data, actorId: guard.user.id })
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true, data: res.data as string | undefined }
}

export async function finalizarAsignacionAction(input: unknown): Promise<GrupoActionState> {
  const guard = await guardCoordinador()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(finalizarAsignacionSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await finalizarAsignacion(parsed.data)
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true, data: res.data as string | undefined }
}

export async function previsualizarRotacionAction(input: unknown): Promise<GrupoActionState> {
  const guard = await guardCoordinador()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(previsualizarRotacionSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await previsualizarRotacion(parsed.data)
  if (!res.ok) return { ok: false, error: res.error }
  return { ok: true, data: res.filas as PropuestaRotacion[] }
}

export async function confirmarRotacionAction(input: unknown): Promise<GrupoActionState> {
  const guard = await guardCoordinador()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(confirmarRotacionSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await confirmarRotacion(parsed.data)
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true, data: res.data as number | undefined }
}

export async function registrarReemplazoAction(input: unknown): Promise<GrupoActionState> {
  const guard = await guardCoordinador()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(registrarReemplazoSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await registrarReemplazo({ ...parsed.data, actorId: guard.user.id })
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true, data: res.data as string | undefined }
}

export async function abrirSesionDelDiaAction(input: unknown): Promise<GrupoActionState> {
  const guard = await guardTutor()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(abrirSesionDelDiaSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await abrirSesionDelDia({ ...parsed.data, actorId: guard.user.id })
  if (!res.ok) return { ok: false, error: res.error }
  return { ok: true, data: res.data as string | undefined }
}

export async function marcarAsistenciaAction(input: unknown): Promise<GrupoActionState> {
  const guard = await guardTutor()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(marcarAsistenciaSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await marcarAsistencia({ ...parsed.data, actorId: guard.user.id })
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true }
}

export async function cerrarGrupoAction(input: unknown): Promise<GrupoActionState> {
  const guard = await guardCoordinador()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(z.object({ grupoId: z.string().uuid() }), input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await cerrarGrupo(parsed.data)
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true, data: res.data as string | undefined }
}

export async function eliminarGrupoAction(input: unknown): Promise<GrupoActionState> {
  const guard = await guardCoordinador()
  if ("error" in guard) return { ok: false, error: guard.error }
  const parsed = parse(eliminarGrupoSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await eliminarGrupo(parsed.data)
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true, data: res.data as string | undefined }
}

const sedeProgramaSchema = z.object({ sedeId: z.string().uuid(), programaId: z.string().uuid() })

export async function agregarSedeProgramaAction(input: unknown): Promise<GrupoActionState> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Sesión inválida." }
  if (!hasFullAccess(user.role)) {
    return { ok: false, error: "Permiso denegado: se requiere Coordinador General o Super Administrador." }
  }
  const parsed = parse(sedeProgramaSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await agregarSedePrograma(parsed.data)
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true }
}

export async function quitarSedeProgramaAction(input: unknown): Promise<GrupoActionState> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Sesión inválida." }
  if (!hasFullAccess(user.role)) {
    return { ok: false, error: "Permiso denegado: se requiere Coordinador General o Super Administrador." }
  }
  const parsed = parse(sedeProgramaSchema, input)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const res = await quitarSedePrograma(parsed.data)
  if (!res.ok) return { ok: false, error: res.error }
  refresh()
  return { ok: true }
}