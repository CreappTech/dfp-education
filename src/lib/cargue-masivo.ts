// ============================================================
// Cargue masivo de estudiantes — constantes y utilidades puras
// Compartidas por: plantilla (route), importación (server action)
// y UI (instrucciones de la página). Sin imports de server/runtime.
// ============================================================

export const CARGUE_MASIVO_COLUMNS = [
  "sede",
  "programa",
  "nombres",
  "apellidos",
  "tipo_documento",
  "numero_documento",
  "fecha_nacimiento",
  "sexo",
  "telefono",
  "correo",
  "direccion",
  "pais",
  "departamento",
  "municipio",
  "barrio",
  "estrato",
  "colegio",
  "grado",
  "canal_captacion",
  "asiste_dfp",
  "asiste_otra_iglesia",
  "otra_iglesia_nombre",
  "acudiente_nombre",
  "acudiente_parentesco",
  "acudiente_tipo_documento",
  "acudiente_numero_documento",
  "acudiente_telefono",
  "acudiente_correo",
  "acudiente_tiene_custodia",
  "consentimiento_general",
  "consentimiento_habeas",
] as const

export type CargueMasivoColumn = (typeof CARGUE_MASIVO_COLUMNS)[number]

export const CARGUE_MASIVO_MAX_FILAS = 300

export type FilaCargue = Record<CargueMasivoColumn, string>

export function normalizarTexto(value: string): string {
  return value
    .toLowerCase()
    .replace(/[áàäâ]/g, "a")
    .replace(/[éèëê]/g, "e")
    .replace(/[íìïî]/g, "i")
    .replace(/[óòöô]/g, "o")
    .replace(/[úùüû]/g, "u")
    .replace(/ñ/g, "n")
    .replace(/ç/g, "c")
    .replace(/\s+/g, " ")
    .trim()
}

export function validarEncabezados(headers: string[]): { ok: boolean; faltantes: string[] } {
  const present = new Set(headers.map(normalizarTexto))
  const faltantes = CARGUE_MASIVO_COLUMNS.filter((c) => !present.has(normalizarTexto(c)))
  return { ok: faltantes.length === 0, faltantes }
}

/** Mapea una fila (array de strings) a un objeto columnas canónico usando los encabezados. */
export function filaDesdeCabeceras(headers: string[], valores: string[]): FilaCargue {
  const pos: Record<string, number> = {}
  headers.forEach((h, i) => {
    pos[normalizarTexto(h)] = i
  })
  const fila = {} as FilaCargue
  for (const c of CARGUE_MASIVO_COLUMNS) {
    const idx = pos[normalizarTexto(c)]
    fila[c] = idx === undefined ? "" : (valores[idx] ?? "").trim()
  }
  return fila
}

/** Interpreta Sí/No (también true/1/x/acepto). Undefined si viene en blanco. */
export function csvSiono(value: string): boolean | undefined {
  const n = normalizarTexto(value)
  if (!n) return undefined
  return ["si", "s", "true", "1", "x", "acepto"].includes(n) ? true : false
}

export function csvEscapeField(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

export function filaToCsvLine(fila: Record<string, string>): string {
  return CARGUE_MASIVO_COLUMNS.map((c) => csvEscapeField(fila[c] ?? "")).join(",")
}