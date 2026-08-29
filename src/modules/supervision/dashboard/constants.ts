export type SupervisionTab =
  | "resumen"
  | "poblacion"
  | "caracterizacion"
  | "conversion"
  | "equipo"
  | "cumplimiento"
  | "tendencia"

export const SUPERVISION_TABS: { key: SupervisionTab; label: string }[] = [
  { key: "resumen", label: "Resumen" },
  { key: "poblacion", label: "Población" },
  { key: "caracterizacion", label: "Caracterización" },
  { key: "conversion", label: "Conversión y SLA" },
  { key: "equipo", label: "Equipo" },
  { key: "cumplimiento", label: "Cumplimiento" },
  { key: "tendencia", label: "Tendencia" },
]

export const DEFAULT_TAB: SupervisionTab = "resumen"

export const SUPERVISION_TAB_LABELS: Record<SupervisionTab, string> = Object.fromEntries(
  SUPERVISION_TABS.map((t) => [t.key, t.label])
) as Record<SupervisionTab, string>
