import { describe, expect, it } from "vitest"
import { parseCsv } from "./csv-parser"
import {
  CARGUE_MASIVO_COLUMNS,
  csvSiono,
  filaDesdeCabeceras,
  normalizarTexto,
  validarEncabezados,
} from "./cargue-masivo"

describe("parseCsv", () => {
  it("remueve el BOM y parsea encabezados y filas", () => {
    const resultado = parseCsv("\uFEFFa,b,c\r\n1,2,3\r\n4,5,6\r\n")
    expect(resultado.headers).toEqual(["a", "b", "c"])
    expect(resultado.rows).toEqual([
      ["1", "2", "3"],
      ["4", "5", "6"],
    ])
  })

  it("maneja comillas y escapes", () => {
    const resultado = parseCsv('a,b\n"Hola, mundo","dijo: ""genial"""\n')
    expect(resultado.rows[0]).toEqual(['Hola, mundo', 'dijo: "genial"'])
  })

  it("ignora filas vacías y completa columnas faltantes", () => {
    const resultado = parseCsv("a,b,c\n1,2\n\n,,\n3,4,5\n")
    expect(resultado.rows).toEqual([
      ["1", "2", ""],
      ["3", "4", "5"],
    ])
  })

  it("no agrega fila fantasma con salto de línea final", () => {
    const resultado = parseCsv("a,b\n1,2\n")
    expect(resultado.rows).toHaveLength(1)
  })

  it("devuelve headers vacíos para texto vacío", () => {
    expect(parseCsv("").headers).toEqual([])
  })
})

describe("validarEncabezados", () => {
  it("acepta la plantilla canónica", () => {
    const validacion = validarEncabezados([...CARGUE_MASIVO_COLUMNS])
    expect(validacion.ok).toBe(true)
    expect(validacion.faltantes).toEqual([])
  })

  it("detecta columnas faltantes", () => {
    const validacion = validarEncabezados([...CARGUE_MASIVO_COLUMNS].slice(0, -2))
    expect(validacion.ok).toBe(false)
    expect(validacion.faltantes).toHaveLength(2)
  })
})

describe("filaDesdeCabeceras", () => {
  it("mapea valores por posición de columna", () => {
    const fila = filaDesdeCabeceras([...CARGUE_MASIVO_COLUMNS], ["Sede A", "Programa X", "Juan"])
    expect(fila.sede).toBe("Sede A")
    expect(fila.programa).toBe("Programa X")
    expect(fila.nombres).toBe("Juan")
    expect(fila.consentimiento_habeas).toBe("")
  })
})

describe("csvSiono", () => {
  it("interpreta variantes de Sí y No", () => {
    expect(csvSiono("Sí")).toBe(true)
    expect(csvSiono("si")).toBe(true)
    expect(csvSiono("true")).toBe(true)
    expect(csvSiono("x")).toBe(true)
    expect(csvSiono("no")).toBe(false)
    expect(csvSiono("")).toBeUndefined()
    expect(csvSiono("  ")).toBeUndefined()
  })
})

describe("normalizarTexto", () => {
  it("normaliza acentos, mayúsculas y espacios", () => {
    expect(normalizarTexto("  El Templo de Sión ")).toBe("el templo de sion")
    expect(normalizarTexto("Bogotá D.C.")).toBe("bogota d.c.")
  })
})