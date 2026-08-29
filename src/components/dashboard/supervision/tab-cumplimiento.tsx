import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartCard } from "@/components/charts/chart-card"
import { HorizontalBarChart } from "@/components/charts/charts"
import { EmptyState } from "@/components/charts/empty-state"
import { getConsentimientosAgregados, getDuplicados, getConsentimientosPorTipo } from "@/lib/dal"

const CONSENTIMIENTO_LABELS: Record<string, string> = {
  general: "Consentimiento general",
  habeas_data: "Habeas data",
}

function percentageBar(pct: number) {
  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-3 rounded-full bg-primary" style={{ width: `${pct}%` }} />
    </div>
  )
}

export async function TabCumplimiento() {
  const [consentimientos, duplicados, porTipo] = await Promise.all([
    getConsentimientosAgregados(),
    getDuplicados(),
    getConsentimientosPorTipo(),
  ])

  const total = consentimientos?.total ?? 0
  const otorgados = consentimientos?.otorgados ?? 0
  const pct = consentimientos?.pct_otorgado ?? 0

  const tipoData = porTipo.map((t) => ({
    tipo: CONSENTIMIENTO_LABELS[t.tipo] ?? t.tipo,
    pct: t.pct_otorgado,
  }))

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <CardHeader className="px-0 pt-0">
          <CardTitle className="text-base">Consentimientos otorgados</CardTitle>
          <p className="text-sm text-muted-foreground">
            Porcentaje de estudiantes confirmados con consentimiento informado.
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {total > 0 ? (
            <div className="space-y-3">
              <div className="flex items-end justify-between">
                <p className="text-4xl font-bold tracking-tight text-foreground">{pct}%</p>
                <p className="text-sm text-muted-foreground">
                  {otorgados} de {total} total
                </p>
              </div>
              {percentageBar(pct)}
            </div>
          ) : (
            <EmptyState message="No hay estudiantes confirmados con registros de consentimiento." />
          )}
        </CardContent>
      </Card>

      <ChartCard
        title="Consentimientos por tipo"
        description="Porcentaje de otorgados por tipo de consentimiento (solo %, sin valores nominales)"
        data={tipoData}
        columns={[
          { header: "Tipo", accessor: (r) => r.tipo },
          { header: "% Otorgado", accessor: (r) => `${r.pct}%` },
        ]}
      >
        {tipoData.some((d) => d.pct > 0) ? (
          <HorizontalBarChart
            data={tipoData}
            dataKey="pct"
            nameKey="tipo"
          />
        ) : (
          <EmptyState message="Sin datos de consentimientos por tipo todavía." />
        )}
      </ChartCard>

      <Card className="p-6">
        <CardHeader className="px-0 pt-0">
          <CardTitle className="text-base">Posibles duplicados</CardTitle>
          <p className="text-sm text-muted-foreground">
            Grupos de documentos repetidos (pendientes de revisión). Sin datos personales.
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {duplicados.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Tipo documento</th>
                    <th className="py-2 pr-3 font-medium">Documento</th>
                    <th className="py-2 pr-3 text-right font-medium">Ocurrencias</th>
                    <th className="py-2 pr-3 text-right font-medium">Pendientes</th>
                  </tr>
                </thead>
                <tbody>
                  {duplicados.map((d, i) => (
                    <tr key={i} className="border-b border-border/50 last:border-0">
                      <td className="py-2 pr-3">{d.tipo_documento}</td>
                      <td className="py-2 pr-3 font-mono">{d.numero_documento}</td>
                      <td className="py-2 pr-3 text-right font-medium">{d.ocurrencias}</td>
                      <td className="py-2 pr-3 text-right">{d.pendientes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState message="No se detectaron documentos duplicados." />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
