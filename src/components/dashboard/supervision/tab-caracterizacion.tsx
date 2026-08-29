import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartCard } from "@/components/charts/chart-card"
import { HorizontalBarChart, PopulationPyramidChart, type PyramidRow } from "@/components/charts/charts"
import { EmptyState } from "@/components/charts/empty-state"
import {
  getCaracterizacionEdadSexo,
  getCaracterizacionEstrato,
  getCaracterizacionColegioGrado,
} from "@/lib/dal"

const BUCKET_ORDER = ["0-4", "5-9", "10-13", "14-17", "18-25", "26-35", "36-50", "51+"]

function buildPyramid(
  rows: { bucket_edad: string; sexo: string; total: number }[]
): PyramidRow[] {
  return BUCKET_ORDER.map((bucket) => {
    let hombres = 0
    let mujeres = 0
    for (const r of rows) {
      if (r.bucket_edad !== bucket) continue
      if (r.sexo === "M") hombres += r.total
      if (r.sexo === "F") mujeres += r.total
    }
    return { bucket, hombres, mujeres }
  })
}

export async function TabCaracterizacion() {
  const [edadSexo, estrato, colegioGrado] = await Promise.all([
    getCaracterizacionEdadSexo(),
    getCaracterizacionEstrato(),
    getCaracterizacionColegioGrado(),
  ])

  const pyramid = buildPyramid(edadSexo)
  const hasPyramid = pyramid.some((p) => p.hombres > 0 || p.mujeres > 0)

  const estratoData = estrato.map((e) => ({
    estrato: e.estrato !== null ? `Estrato ${e.estrato}` : "N/E",
    total: e.total,
  }))

  const colegioData = colegioGrado.map((c) => ({
    colegio: c.colegio ?? "Sin colegio",
    grado: c.grado ?? "N/E",
    total: c.total,
  }))

  return (
    <div className="space-y-6">
      <ChartCard
        title="Pirámide poblacional"
        description="Estudiantes confirmados por rango de edad y sexo"
        data={pyramid}
        columns={[
          { header: "Rango de edad", accessor: (r) => r.bucket },
          { header: "Hombres", accessor: (r) => r.hombres },
          { header: "Mujeres", accessor: (r) => r.mujeres },
        ]}
      >
        {hasPyramid ? <PopulationPyramidChart data={pyramid} /> : <EmptyState />}
      </ChartCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Distribución por estrato socioeconómico"
          data={estratoData}
          columns={[
            { header: "Estrato", accessor: (r) => r.estrato },
            { header: "Estudiantes", accessor: (r) => r.total },
          ]}
        >
          {estratoData.some((d) => d.total > 0) ? (
            <HorizontalBarChart data={estratoData} dataKey="total" nameKey="estrato" />
          ) : (
            <EmptyState />
          )}
        </ChartCard>

        <Card className="p-6">
          <CardHeader className="px-0 pt-0">
            <CardTitle className="text-base">Colegios con más estudiantes</CardTitle>
            <p className="text-sm text-muted-foreground">Top 10 por colegio y grado</p>
          </CardHeader>
          <CardContent className="p-0">
            {colegioData.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">Colegio</th>
                      <th className="py-2 pr-3 font-medium">Grado</th>
                      <th className="py-2 pr-3 text-right font-medium">Estudiantes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {colegioData.map((c, i) => (
                      <tr key={i} className="border-b border-border/50 last:border-0">
                        <td className="max-w-[220px] truncate py-2 pr-3" title={c.colegio}>
                          {c.colegio}
                        </td>
                        <td className="py-2 pr-3">{c.grado}</td>
                        <td className="py-2 pr-3 text-right font-medium">{c.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
