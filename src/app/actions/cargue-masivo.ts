"use server"

import { refresh } from "next/cache"
import { getCurrentUser } from "@/lib/dal"
import {
  getSedesParaBandeja,
  getProgramasCatalogo,
  getPaises,
  getDepartamentos,
  getMunicipios,
  getBarrios,
} from "@/lib/dal"
import { puedeRegistrar, registrarSolicitud } from "@/lib/dal/solicitudes"
import {
  baseInput,
  acudienteInput,
  fechasInput,
  validatedFecha,
  consentimientosInput,
} from "@/lib/validacion-solicitud"
import {
  CARGUE_MASIVO_MAX_FILAS,
  type FilaCargue,
  csvSiono,
  filaDesdeCabeceras,
  normalizarTexto,
  validarEncabezados,
} from "@/lib/cargue-masivo"
import { parseCsv } from "@/lib/csv-parser"

export interface FilaCargueResultado {
  fila: number
  nombre: string
  ok: boolean
  error?: string
  id?: string
}

export interface CargueMasivoResultado {
  total: number
  exitos: number
  errores: number
  resultados: FilaCargueResultado[]
}

export interface CargueMasivoActionState {
  ok: boolean
  error?: string
  resultado?: CargueMasivoResultado
}

interface MapasCargue {
  sedes: Map<string, string>
  programas: Map<string, string>
  paises: Map<string, string>
  departamentos: Map<string, { id: string; country_id: string }>
  municipios: Map<string, { id: string; departamento_id: string }>
  barrios: Map<string, { id: string; municipio_id: string }>
}

async function construirMapas(): Promise<{ mapas: MapasCargue; sedesScope: Set<string> }> {
  const [sedes, programas, paises, departamentos, municipios, barrios] = await Promise.all([
    getSedesParaBandeja(),
    getProgramasCatalogo(),
    getPaises(),
    getDepartamentos(),
    getMunicipios(),
    getBarrios(),
  ])

  return {
    mapas: {
      sedes: new Map(sedes.map((s) => [normalizarTexto(s.name), s.id])),
      programas: new Map(programas.map((p) => [normalizarTexto(p.name), p.id])),
      paises: new Map(paises.map((p) => [normalizarTexto(p.name), p.id])),
      departamentos: new Map(
        departamentos.map((d) => [normalizarTexto(d.name), { id: d.id, country_id: d.country_id }])
      ),
      municipios: new Map(
        municipios.map((m) => [normalizarTexto(m.name), { id: m.id, departamento_id: m.departamento_id }])
      ),
      barrios: new Map(
        barrios.map((b) => [normalizarTexto(b.name), { id: b.id, municipio_id: b.municipio_id }])
      ),
    },
    sedesScope: new Set(sedes.map((s) => s.id)),
  }
}

/**
 * Traduce una fila del CSV a un payload de solicitud, resolviendo nombres
 * (sede, programa, territorio) a UUIDs y validando el alcance del usuario.
 * La sede se resuelve dentro de las sedes visibles para el usuario
 * (getSedesParaBandeja), que replica el alcance de la RLS.
 */
function construirPayload(
  fila: FilaCargue,
  m: MapasCargue,
  sedesScope: Set<string>
): { payload?: Record<string, unknown>; error?: string } {
  const out: Record<string, unknown> = {}

  const sedeNombre = fila.sede
  if (!sedeNombre) return { error: "El campo 'sede' es obligatorio." }
  const sedeId = m.sedes.get(normalizarTexto(sedeNombre))
  if (!sedeId) return { error: `La sede '${sedeNombre}' no existe en el catálogo.` }
  if (!sedesScope.has(sedeId)) {
    return { error: `La sede '${sedeNombre}' no está dentro del alcance de tu rol.` }
  }
  out.sede_id = sedeId

  const programaNombre = fila.programa
  if (!programaNombre) return { error: "El campo 'programa' es obligatorio." }
  const programaId = m.programas.get(normalizarTexto(programaNombre))
  if (!programaId) return { error: `El programa '${programaNombre}' no existe en el catálogo.` }
  out.programa_id = programaId

  // Territorio con validación jerárquica (país → departamento → municipio → barrio).
  const pais = normalizarTexto(fila.pais)
  const departamento = normalizarTexto(fila.departamento)
  const municipio = normalizarTexto(fila.municipio)
  const barrio = normalizarTexto(fila.barrio)

  if (pais) {
    const paisId = m.paises.get(pais)
    if (!paisId) return { error: `El país '${fila.pais}' no existe en el catálogo.` }
    out.pais_id = paisId
  }
  if (departamento) {
    if (!pais) return { error: "Para indicar el departamento primero debes indicar el país." }
    const depto = m.departamentos.get(departamento)
    if (!depto) return { error: `El departamento '${fila.departamento}' no existe en el catálogo.` }
    if (depto.country_id !== out.pais_id) {
      return { error: `El departamento '${fila.departamento}' no pertenece al país indicado.` }
    }
    out.departamento_id = depto.id
  }
  if (municipio) {
    if (!departamento) return { error: "Para indicar el municipio primero debes indicar el departamento." }
    const mun = m.municipios.get(municipio)
    if (!mun) return { error: `El municipio '${fila.municipio}' no existe en el catálogo.` }
    if (mun.departamento_id !== out.departamento_id) {
      return { error: `El municipio '${fila.municipio}' no pertenece al departamento indicado.` }
    }
    out.municipio_id = mun.id
  }
  if (barrio) {
    if (!municipio) return { error: "Para indicar el barrio primero debes indicar el municipio." }
    const bar = m.barrios.get(barrio)
    if (!bar) return { error: `El barrio '${fila.barrio}' no existe en el catálogo.` }
    if (bar.municipio_id !== out.municipio_id) {
      return { error: `El barrio '${fila.barrio}' no pertenece al municipio indicado.` }
    }
    out.barrio_id = bar.id
  }

  // Datos personales (los vacíos se envían como null; el RPC los normaliza).
  out.nombres = fila.nombres
  out.apellidos = fila.apellidos
  out.tipo_documento = fila.tipo_documento || "OTRO"
  out.numero_documento = fila.numero_documento
  out.fecha_nacimiento = fila.fecha_nacimiento
  out.telefono = fila.telefono || null
  out.correo = fila.correo || null
  out.direccion = fila.direccion || null
  out.sexo = fila.sexo || null
  out.estrato = fila.estrato ? Number(fila.estrato) : null
  out.colegio = fila.colegio || null
  out.grado = fila.grado || null
  out.canal_captacion = fila.canal_captacion || null
  out.asiste_dfp = csvSiono(fila.asiste_dfp) ?? false
  out.asiste_otra_iglesia = csvSiono(fila.asiste_otra_iglesia) ?? false
  out.otra_iglesia_nombre = fila.otra_iglesia_nombre || null

  // Acudiente
  out.acudiente_nombre = fila.acudiente_nombre || null
  out.acudiente_parentesco = fila.acudiente_parentesco || null
  out.acudiente_tipo_documento = fila.acudiente_tipo_documento || null
  out.acudiente_numero_documento = fila.acudiente_numero_documento || null
  out.acudiente_telefono = fila.acudiente_telefono || null
  out.acudiente_correo = fila.acudiente_correo || null
  out.acudiente_tiene_documento_custodia = csvSiono(fila.acudiente_tiene_custodia) ?? false

  // Consentimientos por fila: ambos deben estar marcados como Sí.
  if (csvSiono(fila.consentimiento_general) !== true || csvSiono(fila.consentimiento_habeas) !== true) {
    return { error: "Ambos consentimientos deben estar marcados como 'Sí' en la fila." }
  }
  out.consentimientos = [
    { tipo: "general", otorgado: true },
    { tipo: "habeas_data", otorgado: true },
  ]

  return { payload: out }
}

function mostrarNombre(fila: FilaCargue): string {
  const nombre = `${fila.nombres} ${fila.apellidos}`.trim()
  return nombre || "Fila sin nombre"
}

function errorDeZod(result: { error?: { issues: { message: string }[] } }): string {
  return result.error?.issues?.[0]?.message ?? "Datos inválidos."
}

/** Importación de estudiantes vía CSV. La escritura siempre pasa por el RPC
 * registrar_solicitud (SECURITY DEFINER) que valida consentimientos, menores
 * y registra audit. El resultado es parcial: filas válidas se guardan y las
 * inválidas se reportan con su motivo. */
export async function importarEstudiantesMasivoAction(input: {
  contenidoCsv: string
}): Promise<CargueMasivoActionState> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Sesión inválida." }
  if (!puedeRegistrar(user.role)) {
    return { ok: false, error: "Tu rol no tiene permiso para el cargue masivo de estudiantes." }
  }

  const contenido = typeof input?.contenidoCsv === "string" ? input.contenidoCsv : ""
  if (!contenido.trim()) return { ok: false, error: "El archivo está vacío o no se pudo leer." }

  const csv = parseCsv(contenido)
  if (csv.headers.length === 0) {
    return { ok: false, error: "El archivo no tiene encabezados. Descarga nuevamente la plantilla." }
  }

  const encabezados = validarEncabezados(csv.headers)
  if (!encabezados.ok) {
    return {
      ok: false,
      error: `Encabezados inválidos. Faltan columnas: ${encabezados.faltantes.join(", ")}. Descarga nuevamente la plantilla.`,
    }
  }

  if (csv.rows.length === 0) {
    return { ok: false, error: "El archivo no contiene filas de datos." }
  }
  if (csv.rows.length > CARGUE_MASIVO_MAX_FILAS) {
    return {
      ok: false,
      error: `El lote supera el máximo de ${CARGUE_MASIVO_MAX_FILAS} estudiantes por archivo. Dividelo.`,
    }
  }

  const { mapas, sedesScope } = await construirMapas()
  const resultados: FilaCargueResultado[] = []
  let exitos = 0

  for (let i = 0; i < csv.rows.length; i++) {
    const fila = filaDesdeCabeceras(csv.headers, csv.rows[i])
    const numeroFila = i + 1
    const base = { fila: numeroFila, nombre: mostrarNombre(fila) }

    const { payload, error: errorResolver } = construirPayload(fila, mapas, sedesScope)
    if (errorResolver || !payload) {
      resultados.push({ ...base, ok: false, error: errorResolver ?? "Datos inválidos en la fila." })
      continue
    }

    const parsedBase = baseInput.safeParse(payload)
    if (!parsedBase.success) {
      resultados.push({ ...base, ok: false, error: errorDeZod(parsedBase) })
      continue
    }
    const parsedAcudiente = acudienteInput.safeParse(payload)
    if (!parsedAcudiente.success) {
      resultados.push({ ...base, ok: false, error: errorDeZod(parsedAcudiente) })
      continue
    }
    const parsedFecha = fechasInput.safeParse(payload)
    if (!parsedFecha.success) {
      resultados.push({ ...base, ok: false, error: errorDeZod(parsedFecha) })
      continue
    }
    const checkFecha = validatedFecha(parsedFecha.data.fecha_nacimiento)
    if (checkFecha.error) {
      resultados.push({ ...base, ok: false, error: checkFecha.error })
      continue
    }
    const parsedConsent = consentimientosInput.safeParse(payload)
    if (!parsedConsent.success) {
      resultados.push({ ...base, ok: false, error: errorDeZod(parsedConsent) })
      continue
    }

    const res = await registrarSolicitud({
      ...parsedBase.data,
      ...parsedAcudiente.data,
      fecha_nacimiento: checkFecha.fecha!,
      consentimientos: parsedConsent.data.consentimientos,
    })

    if (!res.ok) {
      resultados.push({ ...base, ok: false, error: res.error ?? "No se pudo registrar la fila." })
      continue
    }
    exitos++
    resultados.push({ ...base, ok: true, id: res.id })
  }

  refresh()
  return {
    ok: true,
    resultado: {
      total: resultados.length,
      exitos,
      errores: resultados.length - exitos,
      resultados,
    },
  }
}