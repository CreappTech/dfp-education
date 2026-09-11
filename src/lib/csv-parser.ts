// ============================================================
// Parser CSV minimalista (RFC 4180 básico): comillas, escapes,
// BOM y saltos de línea Windows/Unix. Pensado para servidor y tests.
// ============================================================

export interface CsvParseResult {
  headers: string[]
  rows: string[][]
}

export function parseCsv(text: string): CsvParseResult {
  let s = text
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1)
  s = s.replace(/\r\n/g, "\n").replace(/\r/g, "\n")

  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let inQuotes = false
  let i = 0
  const n = s.length

  while (i < n) {
    const c = s[i]
    if (inQuotes) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += c
      }
    } else if (c === '"') {
      inQuotes = true
    } else if (c === ",") {
      row.push(field)
      field = ""
    } else if (c === "\n") {
      row.push(field)
      rows.push(row)
      row = []
      field = ""
    } else {
      field += c
    }
    i++
  }

  row.push(field)
  // No agregar fila fantasma si el texto terminaba en salto de línea.
  if (!(row.length === 1 && row[0] === "")) {
    rows.push(row)
  }

  const [headersRaw, ...dataRows] = rows
  const headers = (headersRaw ?? []).map((h) => h.trim())
  const rowsFiltradas = dataRows
    .filter((r) => r.length > 0 && r.some((v) => v.trim() !== ""))
    .map((r) => {
      const out = [...r]
      while (out.length < headers.length) out.push("")
      return out.slice(0, headers.length)
    })

  return { headers, rows: rowsFiltradas }
}