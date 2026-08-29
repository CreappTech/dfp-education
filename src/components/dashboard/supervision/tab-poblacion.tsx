import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartCard } from "@/components/charts/chart-card"
import { VerticalBarChart } from "@/components/charts/charts"
import { EmptyState } from "@/components/charts/empty-state"
import { SedeList } from "./sede-list"
import { GeographyTable, type GeoRow } from "./geography-table"
import {
  getPoblacionPorPrograma,
  getPoblacionPorSede,
  getPoblacionGeografia,
} from "@/lib/dal"
import type { SupervisionFilters } from "@/modules/supervision/dashboard/query-params"

export async function TabPoblacion({ filters }: { filters: SupervisionFilters }) {
  const [porPrograma, porSede, geografia] = await Promise.all([
    getPoblacionPorPrograma(),
    getPoblacionPorSede(filters),
    getPoblacionGeografia(filters),
  ])

  const totalEstudiantes = porPrograma.reduce((a, d) => a + (d.estudiantes ?? 0), 0)

  const programaData = porPrograma.map((d) => ({ nombre: d.programa, cantidad: d.estudiantes ?? 0 }))
  const sedeData = porSede.map((d) => ({ sede: d.sede, estudiantes: d.estudiantes ?? 0 }))
  const geoData: GeoRow[] = geografia.map((d) => ({
    pais: d.pais ?? "Sin país",
    paisId: d.pais_id ?? "",
    departamento: d.departamento ?? "Sin departamento",
    departamentoId: d.departamento_id ?? "",
    municipio: d.municipio ?? "Sin municipio",
    estudiantes: d.estudiantes ?? 0,
  }))

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <CardContent className="p-0">
          <p className="text-sm font-medium text-muted-foreground">Estudiantes en tu alcance</p>
          <p className="text-4xl font-bold tracking-tight text-foreground">{totalEstudiantes}</p>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Estudiantes por programa"
          data={programaData}
          columns={[
            { header: "Programa", accessor: (r) => r.nombre },
            { header: "Estudiantes", accessor: (r) => r.cantidad },
          ]}
        >
          {programaData.some((d) => d.cantidad > 0) ? (
            <VerticalBarChart data={programaData} dataKey="cantidad" nameKey="nombre" />
          ) : (
            <EmptyState />
          )}
        </ChartCard>

        <Card className="p-6">
          <CardHeader className="px-0 pt-0">
            <CardTitle className="text-base">Estudiantes por sede</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {sedeData.length > 0 ? <SedeList data={sedeData} /> : <EmptyState />}
          </CardContent>
        </Card>
      </div>

      <Card className="p-6">
        <CardHeader className="px-0 pt-0">
          <CardTitle className="text-base">Distribución geográfica</CardTitle>
          <p className="text-sm text-muted-foreground">
            Filtra por país para ver el desglose por departamento.
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {geoData.length > 0 ? <GeographyTable data={geoData} /> : <EmptyState />}
        </CardContent>
      </Card>
    </div>
  )
}
