"use server"

import { z } from "zod"
import { refresh } from "next/cache"
import { getCurrentUser, getRequestMeta } from "@/lib/dal"
import { createClient } from "@/lib/supabase/server"

export interface ActionState {
  ok: boolean
  error?: string
}

async function logAudit(action: string, entityId: string) {
  try {
    const meta = await getRequestMeta()
    const supabase = await createClient()
    await supabase.rpc("log_audit", {
      p_action: action,
      p_entity: "perfiles",
      p_entity_id: entityId,
      p_ip: meta.ip ?? undefined,
      p_user_agent: meta.userAgent ?? undefined,
    })
  } catch {
    // Best effort: logging must never break a profile update
  }
}

/**
 * Actualiza la ficha del usuario AUTENTICADO únicamente. El destino nunca
 * proviene del input: siempre es la sesión (y RLS perfiles_update_own lo
 * refuerza en la base, preservando además el role).
 */
export async function updateProfileAction(input: {
  nombre: string
  apellido: string
  phone?: string | null
  bio?: string | null
}): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Sesión inválida." }

  const parsed = z
    .object({
      nombre: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }).max(60),
      apellido: z.string().min(2, { message: "El apellido debe tener al menos 2 caracteres." }).max(60),
      phone: z
        .string()
        .trim()
        .max(30, { message: "El teléfono es demasiado largo." })
        .optional()
        .nullable(),
      bio: z
        .string()
        .trim()
        .max(500, { message: "La biografía no puede superar 500 caracteres." })
        .optional()
        .nullable(),
    })
    .safeParse(input)

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }
  }

  const { nombre, apellido, phone, bio } = parsed.data

  const supabase = await createClient()
  const { error } = await supabase
    .from("perfiles")
    .update({
      full_name: `${nombre} ${apellido}`.trim(),
      phone: phone || null,
      bio: bio || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id)

  if (error) {
    console.error("updateProfileAction failed:", error)
    return { ok: false, error: "No se pudo actualizar tu perfil. Intenta de nuevo." }
  }

  await logAudit("PERFIL_EDITAR", user.id)
  refresh()
  return { ok: true }
}

/**
 * Cambio de contraseña del usuario autenticado. Verifica primero la
 * contraseña actual (re-autenticación) y luego aplica la nueva vía Auth.
 */
export async function changePasswordAction(input: {
  currentPassword: string
  newPassword: string
}): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Sesión inválida." }

  const parsed = z
    .object({
      currentPassword: z.string().min(1, { message: "Ingresa tu contraseña actual." }),
      newPassword: z
        .string()
        .min(8, { message: "La nueva contraseña debe tener al menos 8 caracteres." })
        .max(128),
    })
    .safeParse(input)

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." }
  }

  const { currentPassword, newPassword } = parsed.data

  if (!user.email) {
    return { ok: false, error: "Tu cuenta no tiene un correo asociado para verificar la contraseña." }
  }

  const supabase = await createClient()

  // Verificar contraseña actual antes de permitir el cambio
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  })

  if (signInError) {
    if (signInError.message.includes("Invalid login credentials")) {
      return { ok: false, error: "Contraseña actual incorrecta." }
    }
    return { ok: false, error: "No se pudo verificar tu contraseña actual. Intenta de nuevo." }
  }

  const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })

  if (updateError) {
    if (updateError.message.includes("different from the old password")) {
      return { ok: false, error: "La nueva contraseña debe ser diferente a la actual." }
    }
    console.error("changePasswordAction updateUser failed:", updateError)
    return { ok: false, error: "No se pudo cambiar la contraseña. Intenta de nuevo." }
  }

  await logAudit("PERFIL_CAMBIAR_CONTRASENA", user.id)
  return { ok: true }
}