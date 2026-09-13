export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a))
  let y = Math.abs(Math.trunc(b))
  while (y) {
    ;[x, y] = [y, x % y]
  }
  return x
}

export interface AdvertenciaRotacion {
  g: number
  necesitaAdvertencia: boolean
  periodosParaCobertura: number
  tutoresDistintosPorGrupo: number
}

/** Cuando gcd(numTutores, numGrupos) > 1 la rotación no cubre todos los pares. */
export function calcularAdvertencia(numTutores: number, numGrupos: number): AdvertenciaRotacion {
  const g = gcd(numTutores, numGrupos)
  return {
    g,
    necesitaAdvertencia: g > 1,
    periodosParaCobertura: numTutores / g,
    tutoresDistintosPorGrupo: numGrupos / g,
  }
}