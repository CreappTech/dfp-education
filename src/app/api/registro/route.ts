import { NextResponse } from "next/server"
import { registrarSolicitud } from "@/lib/dal/solicitudes"

function error(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status })
}

/**
 * Registro público (landing /registro). El honeypot detecta bots: si el campo
 * oculto viene lleno, respondemos OK sin guardar nada. La validación fuerte
 * (vía, consentimientos, menores, alcance) ocurre en el RPC registrar_solicitud.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return error("JSON inválido.", 400)
  }

  if (typeof body.honeypot === "string" && body.honeypot.length > 0) {
    return NextResponse.json({ ok: true, id: undefined }, { status: 201 })
  }

  const { honeypot: _honeypot, ...payload } = body

  void _honeypot

  const res = await registrarSolicitud(payload)
  if (!res.ok) {
    return error(res.error ?? "No se pudo procesar la solicitud.", 400)
  }

  return NextResponse.json({ ok: true, id: res.id }, { status: 201 })
}