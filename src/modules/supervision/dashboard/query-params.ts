import {
  SUPERVISION_TABS,
  DEFAULT_TAB,
  type SupervisionTab,
} from "./constants"

export type Granularidad = "semana" | "mes"

export interface SupervisionFilters {
  tab: SupervisionTab
  desde?: string
  hasta?: string
  sedeId?: string
  programaId?: string
  paisId?: string
  departamentoId?: string
  municipioId?: string
  granularidad?: Granularidad
}

const isTab = (v: string | undefined): v is SupervisionTab =>
  !!v && SUPERVISION_TABS.some((t) => t.key === v)

export function parseSupervisionParams(
  searchParams: Record<string, string | string[] | undefined>
): SupervisionFilters {
  const get = (key: string): string | undefined => {
    const v = searchParams[key]
    return Array.isArray(v) ? v[0] : v
  }

  const rawTab = get("tab")
  const rawGranularidad = get("granularidad")
  const tab: SupervisionTab = isTab(rawTab) ? rawTab : DEFAULT_TAB
  const granularidad: Granularidad = rawGranularidad === "mes" ? "mes" : "semana"

  return {
    tab,
    desde: get("desde") || undefined,
    hasta: get("hasta") || undefined,
    sedeId: get("sede") || undefined,
    programaId: get("programa") || undefined,
    paisId: get("pais") || undefined,
    departamentoId: get("departamento") || undefined,
    municipioId: get("municipio") || undefined,
    granularidad,
  }
}
