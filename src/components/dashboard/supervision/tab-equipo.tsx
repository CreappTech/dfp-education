import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartCard } from "@/components/charts/chart-card"
import { HorizontalBarChart } from "@/components/charts/charts"
import { EmptyState } from "@/components/charts/empty-state"
import { ROLE_LABELS, type UserRole } from "@/types/database"
import { getEquipoRoles, getSedesSinCoordinador } from "@/lib/dal"
import { Info } from "lucide-react"

export async function TabEquipo() {
  const [roles, sedesSinCoord] = await Promise.all([
    getEquipoRoles(),
    getSedesSinCoordinador(),
  ])

  const rolesData = roles.map((r) => ({
    rol: ROLE_LABELS[r.rol as UserRole] ?? r.rol,
    total: r.total,
  }))

  return (
    <div className="space-y-6">
      <ChartCard
        title="Equipo por rol"
        description="Perfiles activos desglosados por rol"
        data={rolesData}
        columns={[
          { header: "Rol", accessor: (r) => r.rol },
          { header: "Integrantes", accessor: (r) => r.total },
        ]}
      >
        {rolesData.some((d) => d.total > 0) ? (
          <HorizontalBarChart data={rolesData} dataKey="total" nameKey="rol" />
        ) : (
          <EmptyState />
        )}
      </ChartCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <CardHeader className="px-0 pt-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <Info className="h-4 w-4 text-muted-foreground" />
              Alumnos por tutor
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="rounded-lg border border-border bg-muted/50 p-4">
              <p className="text-2xl font-bold text-muted-foreground">N/D</p>
              <p className="text-sm text-muted-foreground">
                Disponible cuando se establezca la relación tutor ↔ alumno en el esquema (campo
                tutor_id o tabla pivote).
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="p-6">
          <CardHeader className="px-0 pt-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <Info className="h-4 w-4 text-muted-foreground" />
              Solicitudes activas por coordinador
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="rounded-lg border border-border bg-muted/50 p-4">
              <p className="text-2xl font-bold text-muted-foreground">N/D</p>
              <p className="text-sm text-muted-foreground">
                Disponible cuando se implemente la vinculación coordinador ↔ solicitudes en la
                bandeja de gestión (F09).
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="p-6">
        <CardHeader className="px-0 pt-0">
          <CardTitle className="text-base">Sedes sin coordinador asignado</CardTitle>
          <p className="text-sm text-muted-foreground">
            Sedes activas sin un miembro coordinador en el equipo.
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {sedesSinCoord.length > 0 ? (
            <ul className="list-inside list-disc space-y-1 text-sm">
              {sedesSinCoord.map((s) => (
                <li key={s.sede_id}>{s.sede}</li>
              ))}
            </ul>
          ) : (
            <EmptyState message="Todas las sedes tienen coordinador asignado." />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
