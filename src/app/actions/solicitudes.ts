"use server"

import { z } from "zod"
import { refresh } from "next/cache"
import { getCurrentUser, gestionaSolicitudes, puedeRegistrar, cambiarEstadoSolicitud } from "@/lib/dal"
import { registrarSolicitud as registrarSolicitudDal } from "@/lib/dal/solicitudes"

export interface ActionState {
  ok: boolean
  error?: string
  id?: string
}

const opcional = (max: number) => z.string().trim().max(max).optional().nullable()

const baseInput = z.object({
  sede_id: z.string().uuid({ message: "Selecciona una sede." }),
  programa_id: z.string().uuid({ message: "Selecciona un programa." }),
  nombres: z.string().trim().min(2, { message: "El nombre debe tener al menos 2 caracteres." }).max(60),
  apellidos: z.string().trim().min(2, { message: "El apellido debe tener al menos 2 caracteres." }).max(60),
  tipo_documento: z.enum(["CC", "TI", "CE", "PA", "RC", "OTRO"], { message: "Tipo de documento inválido." }),
  numero_documento: z.string().trim().min(3, { message: "Número de documento inválido." }).max(30),
  telefono: opcional(30),
  correo: opcional(150).refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
    message: "Correo inválido.",
  }),
  direccion: opcional(200),
  pais_id: opcional(36),
  departamento_id: opcional(36),
  municipio_id: opcional(36),
  barrio_id: opcional(36),
  sexo: z.enum(["M", "F", "O"]).nullable().optional(),
  estrato: z.coerce.number().int().min(1).max(6).nullable().optional(),
  colegio: opcional(150),
  grado: opcional(60),
  canal_captacion: opcional(100),
  asiste_dfp: z.boolean().optional(),
  asiste_otra_iglesia: z.boolean().optional(),
  otra_iglesia_nombre: opcional(150),
})

const acudienteInput = z.object({
  acudiente_nombre: opcional(120),
  acudiente_parentesco: opcional(60),
  acudiente_tipo_documento: z.enum(["CC", "TI", "CE", "PA", "RC", "OTRO"]).nullable().optional(),
  acudiente_numero_documento: opcional(30),
  acudiente_telefono: opcional(30),
  acudiente_correo: opcional(150),
  acudiente_tiene_documento_custodia: z.boolean().optional(),
})

function validatedFecha(value: string): { fecha?: string; error?: string } {
  const fecha = new Date(`${value}T12:00:00`)
  if (Number.isNaN(fecha.getTime())) {
    return { error: "Fecha de nacimiento inválida." }
  }
  const min = new Date("1900-01-01T12:00:00")
  const hoy = new Date()
  hoy.setHours(12, 0, 0, 0)
  if (fecha < min || fecha > hoy) {
    return { error: "La fecha de nacimiento está fuera del rango permitido." }
  }
  return { fecha: value }
}

const fechasInput = z.object({
  fecha_nacimiento: z.string().min(1, { message: "Ingresa la fecha de nacimiento." }),
})

const consentimientoSchema = z.object({
  tipo: z.enum(["general", "habeas_data"]),
  otorgado: z.boolean(),
})

const consentimientosInput = z
  .object({
    consentimientos: z.array(consentimientoSchema).refine(
      (arr) =>
        arr.filter((c) => c.tipo === "general" && c.otorgado).length === 1 &&
        arr.filter((c) => c.tipo === "habeas_data" && c.otorgado).length === 1,
      { message: "Ambos consentimientos deben estar aceptados." }
    ),
  })
  .superRefine((val, ctx) => {
    // Comodín de abajo: la vieja UI mandaba otorgado como string "on".
    // Se toleran ambos, la base valida definitivamente.
    void val
    void ctx
  })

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