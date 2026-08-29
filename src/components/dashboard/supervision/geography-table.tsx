"use client"

import { useMemo, useState } from "react"

export interface GeoRow {
  pais: string
  paisId: string
  departamento: string
  departamentoId: string
  municipio: string
  estudiantes: number
}

export function GeographyTable({ data }: { data: GeoRow[] }) {
  const [selectedPais, setSelectedPais] = useState<string | null>(null)

  const paises = useMemo(() => {
    const map = new Map<string, string>()
    for (const d of data) map.set(d.paisId, d.pais)
    return Array.from(map, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
  }, [data])

  const filtered = selectedPais ? data.filter((d) => d.paisId === selectedPais) : data

  const deptoTotals = useMemo(() => {
    const map = new Map<string, { pais: string; departamento: string; estudiantes: number }>()
    for (const d of filtered) {
      const key = d.departamentoId ?? d.departamento
      const cur = map.get(key) ?? { pais: d.pais, departamento: d.departamento, estudiantes: 0 }
      cur.estudiantes += d.estudiantes
      map.set(key, cur)
    }
    return Array.from(map.values()).sort((a, b) => b.estudiantes - a.estudiantes)
  }, [filtered])

  const total = filtered.reduce((acc, d) => acc + d.estudiantes, 0)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedPais(null)}
          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            selectedPais === null
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground hover:bg-muted/70"
          }`}
        >
          Todos ({paises.length})
        </button>
        {paises.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSelectedPais(p.id)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              selectedPais === p.id
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      <p className="text-sm text-muted-foreground">
        Total de estudiantes en alcance: <span className="font-semibold text-foreground">{total}</span>{" "}
        {selectedPais ? `(${paises.find((p) => p.id === selectedPais)?.name})` : "(todos los países)"}
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="py-2 pr-3 font-medium">País</th>
              <th className="py-2 pr-3 font-medium">Departamento</th>
              <th className="py-2 pr-3 font-medium text-right">Estudiantes</th>
            </tr>
          </thead>
          <tbody>
            {deptoTotals.length === 0 && (
              <tr>
                <td colSpan={3} className="py-6 text-center text-sm text-muted-foreground">
                  Sin datos para mostrar.
                </td>
              </tr>
            )}
            {deptoTotals.map((d, i) => (
              <tr key={i} className="border-b border-border/50 last:border-0">
                <td className="py-2 pr-3">{d.pais}</td>
                <td className="py-2 pr-3">{d.departamento}</td>
                <td className="py-2 pr-3 text-right font-medium">{d.estudiantes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
