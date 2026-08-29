import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartCard } from "@/components/charts/chart-card"
import { HorizontalBarChart } from "@/components/charts/charts"
import { EmptyState } from "@/components/charts/empty-state"
import { Clock, Info } from "lucide-react"
import { getFunnelEstados, getMotivosRechazo } from "@/lib/dal"

const ESTADO_LABELS: Record<string, string> = {
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  rechazado: "Rechazado",
}

const ESTADO_COLORS: Record<string, string> = {
  pendiente: "#F59E0B",
  confirmado: "#10B981",
  rechazado: "#EF4444",
}

export async function TabConversion() {
  const [funnel, motivos] = await Promise.all([
    getFunnelEstados(),
    getMotivosRechazo(),
  ])

  const total = funnel.reduce((a, f) => a + f.total, 0)

  const funnelData = funnel.map((f) => ({
    estado: ESTADO_LABELS[f.estado] ?? f.estado,
    total: f.total,
    pct: total > 0 ? Math.round((f.total / total) * 100) : 0,
  }))

  const motivosData = motivos.map((m) => ({
    motivo: m.motivo,
    total: m.total,
  }))

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <CardHeader className="px-0 pt-0">
          <CardTitle className="text-base">Embudo de conversión</CardTitle>
          <p className="text-sm text-muted-foreground">
            Flujo de solicitudes: Pendiente → Confirmado → Rechazado
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {funnelData.length > 0 ? (
            <div className="space-y-3">
              {funnelData.map((f) => (
                <div key={f.estado} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{f.estado}</span>
                    <span className="text-muted-foreground">
                      {f.total} ({f.pct}%)
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-3 rounded-full transition-all"
                      style={{
                        width: `${f.pct}%`,
                        backgroundColor: ESTADO_COLORS[f.estado] ?? "#64748B",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState />
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <CardHeader className="px-0 pt-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4 text-muted-foreground" />
              Cumplimiento de SLA
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-muted/50 p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Info className="h-4 w-4" />
                  <span>% contactados (&lt;48h)</span>
                </div>
                <p className="mt-1 text-2xl font-bold text-muted-foreground">N/D</p>
                <p className="text-xs text-muted-foreground">
                  Disponible cuando se implemente el seguimiento de contacto (F09-F11)
                </p>
              </div>
              <div className="rounded-lg border border-border bg-muted/50 p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Info className="h-4 w-4" />
                  <span>% escalados a 72h</span>
                </div>
                <p className="mt-1 text-2xl font-bold text-muted-foreground">N/D</p>
                <p className="text-xs text-muted-foreground">
                  Disponible cuando se implemente el seguimiento de contacto (F09-F11)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <ChartCard
          title="Motivos de rechazo"
          description="Solicitudes rechazadas por motivo"
          data={motivosData}
          columns={[
            { header: "Motivo", accessor: (r) => r.motivo },
            { header: "Total", accessor: (r) => r.total },
          ]}
        >
          {motivosData.some((d) => d.total > 0) ? (
            <HorizontalBarChart data={motivosData} dataKey="total" nameKey="motivo" />
          ) : (
            <EmptyState message="Sin rechazos registrados todavía." />
          )}
        </ChartCard>
      </div>

      <Card className="p-6">
        <CardHeader className="px-0 pt-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4 text-muted-foreground" />
            Solicitudes vencidas actualmente
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="rounded-lg border border-border bg-muted/50 p-4">
            <p className="text-2xl font-bold text-muted-foreground">N/D</p>
            <p className="text-sm text-muted-foreground">
              Disponible cuando se implemente el seguimiento de contacto (F09-F11).
              Requiere definición de plazos y timestamps de primer contacto.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
