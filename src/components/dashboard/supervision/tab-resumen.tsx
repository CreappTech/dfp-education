import { Users, FileText, Building2, Copy, TrendingUp, Clock, AlertTriangle } from "lucide-react"
import { KpiCard } from "@/components/charts/kpi-card"
import { ChartCard } from "@/components/charts/chart-card"
import { TrendLineChart } from "@/components/charts/charts"
import { EmptyState } from "@/components/charts/empty-state"
import {
  getDashboardData,
  getSedesSinCoordinador,
  getDuplicados,
  getTendenciaTemporal,
  getFunnelEstados,
} from "@/lib/dal"
import type { DashboardUser } from "@/types/database"
import type { SupervisionFilters } from "@/modules/supervision/dashboard/query-params"
import { subDays, startOfDay, format } from "date-fns"
import type { TendenciaTemporal } from "@/modules/supervision/dashboard/types"
import { es } from "date-fns/locale"

function buildLast30Days(data: TendenciaTemporal[]): { label: string; solicitudes: number }[] {
  const byDay = new Map(data.map((d) => [d.dia, d.solicitudes]))
  const out: { label: string; solicitudes: number }[] = []
  const today = startOfDay(new Date())
  for (let i = 29; i >= 0; i--) {
    const day = subDays(today, i)
    const key = format(day, "yyyy-MM-dd")
    out.push({ label: format(day, "dd MMM", { locale: es }), solicitudes: byDay.get(key) ?? 0 })
  }
  return out
}

export async function TabResumen({
  user,
  filters,
}: {
  user: DashboardUser
  filters: SupervisionFilters
}) {
  const [dashboard, sedesSinCoord, duplicados, tendencia, funnel] = await Promise.all([
    getDashboardData(user),
    getSedesSinCoordinador(),
    getDuplicados(),
    getTendenciaTemporal(filters),
    getFunnelEstados(),
  ])

  const tendencia30 = buildLast30Days(tendencia)
  const duplicadosPendientes = duplicados.reduce((acc, d) => acc + d.pendientes, 0)

  const totalSolicitudes = funnel.reduce((a, f) => a + f.total, 0)
  const confirmados = funnel.find((f) => f.estado === "confirmado")?.total ?? 0
  const pendientes = funnel.find((f) => f.estado === "pendiente")?.total ?? 0
  const tasaConversion = totalSolicitudes > 0
    ? Math.round((confirmados / totalSolicitudes) * 100)
    : 0

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Estudiantes matriculados"
          value={dashboard.estudiantesConfirmados}
          description={`${dashboard.estudiantesNuevosMes} confirmados este mes`}
          icon={Users}
        />
        <KpiCard
          title="Tasa de conversión"
          value={`${tasaConversion}%`}
          description={`${confirmados} de ${totalSolicitudes} solicitudes`}
          icon={TrendingUp}
        />
        <KpiCard
          title="% SLA cumplido"
          value="N/D"
          description="Disponible cuando se implemente el seguimiento de contacto (F09-F11)"
          icon={Clock}
        />
        <KpiCard
          title="Solicitudes vencidas"
          value="N/D"
          description="Disponible cuando se implemente el seguimiento de contacto (F09-F11)"
          icon={AlertTriangle}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Solicitudes pendientes"
          value={pendientes}
          description="Esperando proceso de selección"
          icon={FileText}
        />
        <KpiCard
          title="Sedes sin coordinador"
          value={sedesSinCoord.length}
          description={sedesSinCoord.length > 0 ? "Requiere asignación" : "Todas cubiertas"}
          icon={Building2}
          alert={sedesSinCoord.length > 0}
        />
        <KpiCard
          title="Duplicados pendientes"
          value={duplicadosPendientes}
          description={duplicadosPendientes > 0 ? "Posibles duplicados por revisar" : "Sin alertas"}
          icon={Copy}
          alert={duplicadosPendientes > 0}
        />
      </div>

      <ChartCard
        title="Nuevas solicitudes — últimos 30 días"
        description="Solicitudes registradas por día"
        data={tendencia30}
        columns={[
          { header: "Fecha", accessor: (r) => r.label },
          { header: "Solicitudes", accessor: (r) => r.solicitudes },
        ]}
      >
        {tendencia30.some((d) => d.solicitudes > 0) ? (
          <TrendLineChart data={tendencia30} dataKey="solicitudes" nameKey="label" />
        ) : (
          <EmptyState />
        )}
      </ChartCard>
    </div>
  )
}
