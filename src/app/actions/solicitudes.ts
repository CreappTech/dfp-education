"use server"

import { z } from "zod"
import { refresh } from "next/cache"
import { getCurrentUser, gestionaSolicitudes, puedeRegistrar, cambiarEstadoSolicitud } from "@/lib/dal"
import { registrarSolicitud as registrarSolicitudDal } from "@/lib/dal/solicitudes"
import {
  baseInput,
  acudienteInput,
  fechasInput,
  validatedFecha,
  consentimientosInput,
} from "@/lib/validacion-solicitud"

export interface ActionState {
  ok: boolean
  error?: string
  id?: string
}

export type SolicitudInternaInput = Record<string, unknown>

/** Registro vía interna (usuario logueado con rol que puede registrar). */
export async function registrarSolicitudInternaAction(input: SolicitudInternaInput): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Sesión inválida." }
  if (!puedeRegistrar(user.role)) {
    return { ok: false, error: "Tu rol no tiene permiso para registrar solicitudes." }
  }

  const parsedBase = baseInput.safeParse(input)
  if (!parsedBase.success) {
    return { ok: false, error: parsedBase.error.issues[0]?.message ?? "Datos inválidos." }
  }
  const parsedAcudiente = acudienteInput.safeParse(input)
  if (!parsedAcudiente.success) {
    return { ok: false, error: parsedAcudiente.error.issues[0]?.message ?? "Datos del acudiente inválidos." }
  }
  const parsedFecha = fechasInput.safeParse(input)
  if (!parsedFecha.success) {
    return { ok: false, error: parsedFecha.error.issues[0]?.message ?? "Fecha inválida." }
  }
  const checkFecha = validatedFecha(parsedFecha.data.fecha_nacimiento)
  if (checkFecha.error) return { ok: false, error: checkFecha.error }
  const parsedConsent = consentimientosInput.safeParse(input)
  if (!parsedConsent.success) {
    return { ok: false, error: parsedConsent.error.issues[0]?.message ?? "Consentimientos inválidos." }
  }

  const payload = {
    ...parsedBase.data,
    ...parsedAcudiente.data,
    fecha_nacimiento: checkFecha.fecha!,
    consentimientos: parsedConsent.data.consentimientos,
  }

  const res = await registrarSolicitudDal(payload)
  if (!res.ok) {
    return { ok: false, error: res.error ?? "No se pudo registrar la solicitud." }
  }

  refresh()
  return { ok: true, id: res.id }
}

export interface CambioEstadoInput {
  solicitudId: string
  nuevoEstado: "confirmado" | "rechazado"
  motivo?: string
}

/** Confirmar / rechazar una solicitud desde la bandeja (solo coordinadores). */
export async function cambiarEstadoSolicitudAction(input: CambioEstadoInput): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Sesión inválida." }
  if (!gestionaSolicitudes(user.role)) {
    return { ok: false, error: "Tu rol no permite gestionar solicitudes." }
  }

  const parsed = z
    .object({
      solicitudId: z.string().uuid({ message: "Solicitud inválida." }),
      nuevoEstado: z.enum(["confirmado", "rechazado"]),
      motivo: z.string().trim().max(300).optional().nullable(),
    })
    .safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }
  }
  if (parsed.data.nuevoEstado === "rechazado" && !parsed.data.motivo?.trim()) {
    return { ok: false, error: "El motivo es obligatorio para rechazar una solicitud." }
  }

  const res = await cambiarEstadoSolicitud({
    solicitudId: parsed.data.solicitudId,
    nuevoEstado: parsed.data.nuevoEstado,
    motivo: parsed.data.motivo ?? undefined,
  })
  if (!res.ok) {
    return { ok: false, error: res.error ?? "No se pudo cambiar el estado." }
  }

  refresh()
  return { ok: true }
}