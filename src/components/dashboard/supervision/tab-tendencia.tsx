import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartCard } from "@/components/charts/chart-card"
import { TrendLineChart } from "@/components/charts/charts"
import { EmptyState } from "@/components/charts/empty-state"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { getTendenciaTemporal } from "@/lib/dal"
import type { SupervisionFilters, Granularidad } from "@/modules/supervision/dashboard/query-params"
import type { TendenciaTemporal } from "@/modules/supervision/dashboard/types"
import { parseISO, startOfISOWeek, startOfMonth, format, subWeeks, subMonths } from "date-fns"
import { es } from "date-fns/locale"

function bucketize(data: TendenciaTemporal[], granularidad: Granularidad) {
  const map = new Map<string, number>()
  const fmt = granularidad === "mes" ? "MMM yyyy" : "'Semana del' dd MMM"
  for (const d of data) {
    const date = parseISO(d.dia)
    const start =
      granularidad === "mes" ? startOfMonth(date) : startOfISOWeek(date)
    const key = format(start, fmt, { locale: es })
    map.set(key, (map.get(key) ?? 0) + d.solicitudes)
  }
  return Array.from(map, ([label, solicitudes]) => ({ label, solicitudes }))
}

function computePreviousPeriod(
  filters: SupervisionFilters,
  granularidad: Granularidad
): { desde: string; hasta: string } {
  const now = new Date()
  let desde: Date
  let hasta: Date

  if (filters.desde && filters.hasta) {
    desde = parseISO(filters.desde)
    hasta = parseISO(filters.hasta)
  } else {
    hasta = now
    desde = granularidad === "mes" ? subMonths(now, 3) : subWeeks(now, 4)
  }

  const duration = hasta.getTime() - desde.getTime()
  const prevHasta = new Date(desde.getTime() - 1)
  const prevDesde = new Date(prevHasta.getTime() - duration)

  return {
    desde: format(prevDesde, "yyyy-MM-dd"),
    hasta: format(prevHasta, "yyyy-MM-dd"),
  }
}

function mergePeriods(
  current: { label: string; solicitudes: number }[],
  previous: { label: string; solicitudes: number }[]
) {
  const prevMap = new Map(previous.map((d) => [d.label, d.solicitudes]))
  const allLabels = [...new Set([...current.map((d) => d.label), ...previous.map((d) => d.label)])]
  const sorted = allLabels.sort()

  return sorted.map((label) => ({
    label,
    solicitudes: current.find((d) => d.label === label)?.solicitudes ?? 0,
    periodo_anterior: prevMap.get(label) ?? 0,
  }))
}

export async function TabTendencia({
  filters,
  granularidad,
}: {
  filters: SupervisionFilters
  granularidad: Granularidad
}) {
  const prevPeriod = computePreviousPeriod(filters, granularidad)

  const [raw, rawPrev] = await Promise.all([
    getTendenciaTemporal(filters),
    getTendenciaTemporal({
      ...filters,
      desde: prevPeriod.desde,
      hasta: prevPeriod.hasta,
    }),
  ])

  const data = bucketize(raw, granularidad)
  const dataPrev = bucketize(rawPrev, granularidad)
  const merged = mergePeriods(data, dataPrev)

  const total = data.reduce((a, d) => a + d.solicitudes, 0)
  const totalPrev = dataPrev.reduce((a, d) => a + d.solicitudes, 0)
  const delta = totalPrev > 0 ? Math.round(((total - totalPrev) / totalPrev) * 100) : null

  const switchHref = (g: Granularidad) => {
    const params = new URLSearchParams()
    params.set("tab", "tendencia")
    if (filters.desde) params.set("desde", filters.desde)
    if (filters.hasta) params.set("hasta", filters.hasta)
    params.set("granularidad", g)
    return `/dashboard?${params.toString()}`
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <CardHeader className="px-0 pt-0">
          <CardTitle className="text-base">Tendencia de solicitudes</CardTitle>
          <p className="text-sm text-muted-foreground">
            Total en el periodo: <span className="font-semibold text-foreground">{total}</span>
            {delta !== null && (
              <span className={cn(
                "ml-2 text-xs font-medium",
                delta > 0 ? "text-green-600" : delta < 0 ? "text-red-600" : "text-muted-foreground"
              )}>
                {delta > 0 ? "↑" : delta < 0 ? "↓" : "→"} {Math.abs(delta)}% vs periodo anterior
              </span>
            )}
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <div className="mb-4 inline-flex rounded-lg bg-muted p-0.5" role="tablist" aria-label="Granularidad">
            {(["semana", "mes"] as Granularidad[]).map((g) => (
              <Link
                key={g}
                href={switchHref(g)}
                role="tab"
                aria-selected={granularidad === g}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors",
                  granularidad === g
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {g === "mes" ? "Mensual" : "Semanal"}
              </Link>
            ))}
          </div>

          <ChartCard
            title={`Solicitudes por ${granularidad === "mes" ? "mes" : "semana"}`}
            data={merged}
            columns={[
              { header: "Periodo", accessor: (r) => r.label },
              { header: "Actual", accessor: (r) => r.solicitudes },
              { header: "Anterior", accessor: (r) => r.periodo_anterior },
            ]}
          >
            {merged.some((d) => d.solicitudes > 0 || d.periodo_anterior > 0) ? (
              <TrendLineChart
                data={merged}
                dataKey="solicitudes"
                nameKey="label"
                secondDataKey="periodo_anterior"
                secondName="Periodo anterior"
              />
            ) : (
              <EmptyState />
            )}
          </ChartCard>
        </CardContent>
      </Card>
    </div>
  )
}
