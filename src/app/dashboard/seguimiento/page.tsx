import { PageHeader } from "@/components/dashboard/page-header"
import { Card } from "@/components/ui/card"

export const metadata = {
  title: "Seguimiento",
}

export default function SeguimientoPage() {
  return (
    <>
      <PageHeader
        title="Seguimiento Académico"
        description="Monitoreo del progreso de estudiantes por programa"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Seguimiento" },
        ]}
      />

      <Card>
        <div className="p-6">
          <h3 className="text-lg font-semibold text-foreground mb-2">Progreso General</h3>
          <p className="text-sm text-muted-foreground">
            El módulo de seguimiento académico estará disponible próximamente.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-y-2 border-t border-border sm:grid-cols-3">
          {["Por Comenzar", "En Progreso", "Completado"].map((label) => (
            <div key={label} className="p-6 text-center border-b sm:border-b-0 sm:border-r sm:last:border-r-0">
              <p className="text-2xl font-bold text-foreground">0</p>
              <p className="text-xs text-muted-foreground mt-1">{label}</p>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}