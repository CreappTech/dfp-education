import { Users, BookOpen, MapPin, BarChart3, ArrowUpRight, Clock } from "lucide-react"
import { PageHeader } from "@/components/dashboard/page-header"
import { StatCard } from "@/components/dashboard/stat-card"
import { Card } from "@/components/ui/card"

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Resumen general del sistema de registro de estudiantes"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard
          title="Estudiantes"
          value="1,234"
          change="+12.5% vs mes anterior"
          trend="up"
          icon={Users}
        />
        <StatCard
          title="Programas"
          value="8"
          change="+2 nuevos este mes"
          trend="up"
          icon={BookOpen}
        />
        <StatCard
          title="Sedes"
          value="5"
          change="Sin cambios"
          trend="up"
          icon={MapPin}
        />
        <StatCard
          title="Seguimiento"
          value="89%"
          change="+3.2% vs mes anterior"
          trend="up"
          icon={BarChart3}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">Actividad Reciente</h3>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="space-y-4">
            {[
              { action: "Nuevo estudiante registrado", detail: "Carlos Pérez — Programa de Inglés", time: "Hace 2 horas" },
              { action: "Programa actualizado", detail: "Matemáticas Avanzadas — Plan 2025", time: "Hace 5 horas" },
              { action: "Seguimiento completado", detail: "Evaluación trimestral — Sede Norte", time: "Ayer" },
              { action: "Nuevo usuario creado", detail: "María López — Coordinadora", time: "Hace 2 días" },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-3 pb-4 border-b border-border last:border-0 last:pb-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 shrink-0">
                  <ArrowUpRight className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{item.action}</p>
                  <p className="text-xs text-muted-foreground truncate">{item.detail}</p>
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">{item.time}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">Accesos Rápidos</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Nuevo Estudiante", href: "/dashboard/estudiantes" },
              { label: "Ver Programas", href: "/dashboard/programas" },
              { label: "Seguimiento", href: "/dashboard/seguimiento" },
              { label: "Configuración", href: "/dashboard/configuracion" },
            ].map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="flex items-center gap-3 rounded-lg bg-muted/50 p-4 transition-colors hover:bg-muted"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft">
                  <span className="text-lg font-bold text-primary">{item.label[0]}</span>
                </div>
                <span className="text-sm font-medium text-foreground">{item.label}</span>
              </a>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}
