"use server"

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

interface LoginInput {
  usuario: string
  contrasena: string
}

type LoginResult = { ok: true } | { ok: false; error: string }

export async function loginAction(data: LoginInput): Promise<LoginResult> {
  const supabase = await createClient()

  // Format email: assuming username is like "aargaez01" -> "aargaez01@dfp.edu.co" (example domain)
  // Or if it's actual email, use directly. Based on prompt "primera letra del nombre + primer apellido + consecutivo"
  // We'll assume the user types the username and we might need to append a domain or find the user.
  // However, Supabase Auth usually uses email. Let's assume the user registered with email or we use signInWithPassword with email.
  // If the system uses username only, we might need a custom RPC or find the email first.
  // For now, let's assume the input is an email or we map it.
  // Given the prompt "Usuario (formato: ...)", it implies a username.
  // Let's assume for this implementation that the "usuario" is actually the email address or we have a way to resolve it.
  // But wait, the prompt says "Usuario (formato: ...)".
  // If Supabase Auth is used, we need an email.
  // Let's try to treat the input as an email first, or append a dummy domain if it doesn't look like one.
  
  const email = data.usuario.includes("@") 
    ? data.usuario 
    : `${data.usuario}@dfp.edu.co` // Hypothetical domain

  const { error } = await supabase.auth.signInWithPassword({
    email: email,
    password: data.contrasena,
  })

  if (error) {
    // Do not log the raw error here: it may contain the email address and
    // other request details (PII). The user-facing message stays generic.
    if (error.message.includes("Invalid login credentials")) {
      return { ok: false, error: "Usuario o contraseña incorrectos." }
    }
    return { ok: false, error: "Error al iniciar sesión. Por favor intente de nuevo." }
  }

  return { ok: true }
}

export async function logoutAction() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}
