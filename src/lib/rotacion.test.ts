import { describe, expect, it } from "vitest"
import { calcularAdvertencia, gcd } from "./rotacion"

describe("gcd", () => {
  it("computa el máximo común divisor", () => {
    expect(gcd(8, 3)).toBe(1)
    expect(gcd(4, 8)).toBe(4)
    expect(gcd(12, 18)).toBe(6)
    expect(gcd(0, 5)).toBe(5)
  })
})

describe("calcularAdvertencia", () => {
  it("8 tutores × 3 grupos (gcd=1): cobertura completa, sin advertencia", () => {
    const r = calcularAdvertencia(8, 3)
    expect(r.g).toBe(1)
    expect(r.necesitaAdvertencia).toBe(false)
    expect(r.periodosParaCobertura).toBe(8)
    // 8×3 = 24 asignaciones; cada tutor visita cada grupo exactamente una vez.
    expect(r.tutoresDistintosPorGrupo).toBe(3)
  })

  it("4 tutores × 8 grupos (gcd=4): cada grupo ve 2 tutores distintos en 1 periodo", () => {
    const r = calcularAdvertencia(4, 8)
    expect(r.g).toBe(4)
    expect(r.necesitaAdvertencia).toBe(true)
    expect(r.tutoresDistintosPorGrupo).toBe(2)
    expect(r.periodosParaCobertura).toBe(1)
  })

  it("6 tutores × 9 grupos (gcd=3): 2 periodos y 3 tutores por grupo", () => {
    const r = calcularAdvertencia(6, 9)
    expect(r.g).toBe(3)
    expect(r.periodosParaCobertura).toBe(2)
    expect(r.tutoresDistintosPorGrupo).toBe(3)
  })

  it("no divide por cero cuando no hay grupos", () => {
    const r = calcularAdvertencia(4, 0)
    expect(r.g).toBe(4)
    expect(r.necesitaAdvertencia).toBe(true)
  })
})