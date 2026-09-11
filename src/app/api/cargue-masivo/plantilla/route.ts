import { NextResponse } from "next/server"
import { getCurrentUser, getProgramasCatalogo, getPaises } from "@/lib/dal"
import { getSedesParaBandeja } from "@/lib/dal/solicitudes"
import { puedeRegistrar } from "@/lib/dal/solicitudes"
import { CARGUE_MASIVO_COLUMNS, csvEscapeField } from "@/lib/cargue-masivo"

const FILE_NAME = "plantilla_cargue_estudiantes.csv"

function error(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, { status })
}

function ejemplo(sede: string, programa: string, pais: string): Record<string, string> {
  return {
    sede,
    programa,
    nombres: "Ana María",
    apellidos: "Gómez Pérez",
    tipo_documento: "CC",
    numero_documento: "1012345678",
    fecha_nacimiento: "2000-05-15",
    sexo: "F",
    telefono: "3001234567",
    correo: "ana.gomez@ejemplo.com",
    direccion: "Calle 1 # 2-30",
    pais,
    departamento: "",
    municipio: "",
    barrio: "",
    estrato: "2",
    colegio: "",
    grado: "",
    canal_captacion: "Amigo familiar",
    asiste_dfp: "No",
    asiste_otra_iglesia: "No",
    otra_iglesia_nombre: "",
    acudiente_nombre: "",
    acudiente_parentesco: "",
    acudiente_tipo_documento: "",
    acudiente_numero_documento: "",
    acudiente_telefono: "",
    acudiente_correo: "",
    acudiente_tiene_custodia: "",
    consentimiento_general: "Sí",
    consentimiento_habeas: "Sí",
  }
}

/** Descarga de la plantilla CSV para cargue masivo (vía interna: coordinadores). */
export async function GET() {
  const user = await getCurrentUser()
  if (!user) return error("Sesión inválida.", 401)
  if (!puedeRegistrar(user.role)) {
    return error("Tu rol no tiene permiso para descargar la plantilla.", 403)
  }

  const [sedes, programas, paises] = await Promise.all([
    getSedesParaBandeja(),
    getProgramasCatalogo(),
    getPaises(),
  ])

  const sede = sedes[0]?.name ?? "Nombre de la sede"
  const programa = programas[0]?.name ?? "Nombre del programa"
  const pais = paises[0]?.name ?? "Nombre del país"

  const lineas = [
    CARGUE_MASIVO_COLUMNS.map((c) => csvEscapeField(c)).join(","),
    CARGUE_MASIVO_COLUMNS.map((c) => csvEscapeField(ejemplo(sede, programa, pais)[c] ?? "")).join(","),
  ]

  return new NextResponse("\uFEFF" + lineas.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${FILE_NAME}"`,
      "Cache-Control": "no-store",
    },
  })
}