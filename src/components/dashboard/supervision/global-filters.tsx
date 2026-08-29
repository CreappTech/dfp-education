"use client"

import { useCallback, useMemo } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Select } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import type { SupervisionFilters } from "@/modules/supervision/dashboard/query-params"

export interface FilterOption {
  id: string
  name: string
  parentId?: string | null
}

interface GlobalFiltersProps {
  filters: SupervisionFilters
  paises: FilterOption[]
  departamentos: FilterOption[]
  municipios: FilterOption[]
  sedes: FilterOption[]
  programas: FilterOption[]
}

export function GlobalFilters({
  filters,
  paises,
  departamentos,
  municipios,
  sedes,
  programas,
}: GlobalFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const update = useCallback(
    (patch: Record<string, string | undefined>) => {
      const params = new URLSearchParams(searchParams.toString())
      for (const [key, value] of Object.entries(patch)) {
        if (value) params.set(key, value)
        else params.delete(key)
      }
      router.replace(`${pathname}?${params.toString()}`)
    },
    [router, pathname, searchParams]
  )

  const deptos = useMemo(
    () => (filters.paisId ? departamentos.filter((d) => d.parentId === filters.paisId) : departamentos),
    [departamentos, filters.paisId]
  )
  const munis = useMemo(
    () =>
      filters.departamentoId
        ? municipios.filter((m) => m.parentId === filters.departamentoId)
        : municipios,
    [municipios, filters.departamentoId]
  )

  const clearFilters = useCallback(() => {
    const params = new URLSearchParams()
    const tab = searchParams.get("tab") ?? "resumen"
    params.set("tab", tab)
    router.replace(`${pathname}?${params.toString()}`)
  }, [router, pathname, searchParams])

  const hasFilters =
    !!filters.desde ||
    !!filters.hasta ||
    !!filters.sedeId ||
    !!filters.programaId ||
    !!filters.paisId ||
    !!filters.departamentoId ||
    !!filters.municipioId

  return (
    <fieldset className="mb-6 grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-6">
      <legend className="sr-only">Filtros globales</legend>

      <div className="space-y-1">
        <Label htmlFor="f-pais" className="text-xs">País</Label>
        <Select
          id="f-pais"
          value={filters.paisId ?? ""}
          onChange={(e) =>
            update({ pais: e.target.value || undefined, departamento: undefined, municipio: undefined })
          }
        >
          <option value="">Todos</option>
          {paises.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </Select>
      </div>

      <div className="space-y-1">
        <Label htmlFor="f-depto" className="text-xs">Departamento</Label>
        <Select
          id="f-depto"
          value={filters.departamentoId ?? ""}
          onChange={(e) => update({ departamento: e.target.value || undefined, municipio: undefined })}
          disabled={deptos.length === 0}
        >
          <option value="">Todos</option>
          {deptos.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </Select>
      </div>

      <div className="space-y-1">
        <Label htmlFor="f-muni" className="text-xs">Municipio</Label>
        <Select
          id="f-muni"
          value={filters.municipioId ?? ""}
          onChange={(e) => update({ municipio: e.target.value || undefined })}
          disabled={munis.length === 0}
        >
          <option value="">Todos</option>
          {munis.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </Select>
      </div>

      <div className="space-y-1">
        <Label htmlFor="f-sede" className="text-xs">Sede</Label>
        <Select
          id="f-sede"
          value={filters.sedeId ?? ""}
          onChange={(e) => update({ sede: e.target.value || undefined })}
        >
          <option value="">Todas</option>
          {sedes.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </Select>
      </div>

      <div className="space-y-1">
        <Label htmlFor="f-programa" className="text-xs">Programa</Label>
        <Select
          id="f-programa"
          value={filters.programaId ?? ""}
          onChange={(e) => update({ programa: e.target.value || undefined })}
        >
          <option value="">Todos</option>
          {programas.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </Select>
      </div>

      <div className="space-y-1">
        <Label htmlFor="f-fecha" className="text-xs">Rango de fechas</Label>
        <div className="flex items-center gap-1.5">
          <Input
            id="f-fecha"
            type="date"
            value={filters.desde ?? ""}
            onChange={(e) => update({ desde: e.target.value || undefined })}
            aria-label="Desde"
          />
          <span className="text-muted-foreground">–</span>
          <Input
            type="date"
            value={filters.hasta ?? ""}
            onChange={(e) => update({ hasta: e.target.value || undefined })}
            aria-label="Hasta"
          />
        </div>
      </div>

      {hasFilters && (
        <div className="sm:col-span-2 lg:col-span-6">
          <Button variant="ghost" size="sm" onClick={clearFilters} type="button">
            Limpiar filtros
          </Button>
        </div>
      )}
    </fieldset>
  )
}
