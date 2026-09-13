import { redirect } from "next/navigation"
import { Suspense } from "react"
import Link from "next/link"
import { PageHeader } from "@/components/dashboard/page-header"
import { StatCard } from "@/components/dashboard/stat-card"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SupervisionTabs } from "@/components/dashboard/supervision/supervision-tabs"
import { GlobalFilters } from "@/components/dashboard/supervision/global-filters"
import { TabResumen } from "@/components/dashboard/supervision/tab-resumen"
import { TabPoblacion } from "@/components/dashboard/supervision/tab-poblacion"
import { TabCaracterizacion } from "@/components/dashboard/supervision/tab-caracterizacion"
import { TabConversion } from "@/components/dashboard/supervision/tab-conversion"
import { TabEquipo } from "@/components/dashboard/supervision/tab-equipo"
import { TabCumplimiento } from "@/components/dashboard/supervision/tab-cumplimiento"
import { TabTendencia } from "@/components/dashboard/supervision/tab-tendencia"
import { TabErrorBoundary } from "@/components/dashboard/supervision/tab-error-boundary"
import {
  getCurrentUser,
  getDashboardData,
  timeAgo,
  describeActividad,
  getPaises,
  getDepartamentos,
  getMunicipios,
  getProgramasCatalogo,
  getSedesParaBandeja,
} from "@/lib/dal"
import { hasFullAccess } from "@/types/database"
import { getPendingCoordinators } from "@/lib/dal/memberships"
import { parseSupervisionParams } from "@/modules/supervision/dashboard/query-params"
import { Users, BookOpen, MapPin, ArrowUpRight, Clock, UserCog, TriangleAlert } from "lucide-react"

export const dynamic = "force-dynamic"

const numberFormat = new Intl.NumberFormat("es-CO")

function Skeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl bg-muted" />
        ))}
      </div>
      <div className="h-72 rounded-xl bg-muted" />
    </div>
  )
}

function GenericDashboard({ data }: { data: Awaited<ReturnType<typeof getDashboardData>> }) {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Resumen general del sistema de registro de estudiantes"
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-6">
        <StatCard
          title="Estudiantes"
          value={numberFormat.format(data.estudiantesConfirmados)}
          change={`+${numberFormat.format(data.estudiantesNuevosMes)} confirmados este mes`}
          trend="up"
          icon={Users}
        />
        <StatCard
          title="Programas"
          value={numberFormat.format(data.programasActivos)}
          change="Programas activos"
          trend="up"
          icon={BookOpen}
        />
        <StatCard
          title="Sedes"
          value={numberFormat.format(data.sedesActivas)}
          change="Sedes en tu alcance"
          trend="up"
          icon={MapPin}
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">Actividad Reciente</h3>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </div>
          {data.actividadReciente.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin actividad registrada.</p>
          ) : (
            <div className="space-y-4">
              {data.actividadReciente.map((item) => {
                const { action, detail } = describeActividad(item)
                return (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 pb-4 border-b border-border last:border-0 last:pb-0"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 shrink-0">
                      <ArrowUpRight className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{action}</p>
                      <p className="text-xs text-muted-foreground truncate">{detail}</p>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {timeAgo(item.createdAt)}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">Accesos Rápidos</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Nuevo Estudiante", href: "/dashboard/estudiantes" },
              { label: "Ver Programas", href: "/dashboard/programas" },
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

async function PendingCoordinators() {
  const pending = await getPendingCoordinators()

  if (pending.length === 0) return null

  return (
    <Card className="border-amber-200 bg-amber-50 p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100">
          <TriangleAlert className="h-4 w-4 text-amber-600" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-amber-900">
            Coordinadores pendientes de asignación
          </h3>
          <p className="mt-1 text-xs text-amber-700">
            {pending.length} coordinador{pending.length !== 1 ? "es" : ""} esperando asignación de programa/sede.
          </p>
          <div className="mt-3 space-y-2">
            {pending.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg bg-white/60 px-3 py-2"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{p.fullName}</p>
                  <p className="text-xs text-muted-foreground">{p.email}</p>
                </div>
                <Link href="/usuarios">
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <UserCog className="h-3.5 w-3.5" />
                    Asignar
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  )
}

async function SupervisionDashboard({
  user,
  filters,
}: {
  user: Awaited<ReturnType<typeof getCurrentUser>>
  filters: ReturnType<typeof parseSupervisionParams>
}) {
  let paises: Awaited<ReturnType<typeof getPaises>> = []
  let departamentos: Awaited<ReturnType<typeof getDepartamentos>> = []
  let municipios: Awaited<ReturnType<typeof getMunicipios>> = []
  let sedes: Awaited<ReturnType<typeof getSedesParaBandeja>> = []
  let programas: Awaited<ReturnType<typeof getProgramasCatalogo>> = []

  try {
    ;[paises, departamentos, municipios, sedes, programas] = await Promise.all([
      getPaises(),
      getDepartamentos(),
      getMunicipios(),
      getSedesParaBandeja(),
      getProgramasCatalogo(),
    ])
  } catch {
    // Los filtros son opcionales; si falla un catálogo, se degradan a vacío
  }

  const title = user!.role === "COORDINADOR_PAIS" ? "Supervisión País" : "Dashboard"

  const content = (() => {
    switch (filters.tab) {
      case "resumen":
        return <TabResumen user={user!} filters={filters} />
      case "poblacion":
        return <TabPoblacion filters={filters} />
      case "caracterizacion":
        return <TabCaracterizacion />
      case "conversion":
        return <TabConversion />
      case "equipo":
        return <TabEquipo />
      case "cumplimiento":
        return <TabCumplimiento />
      case "tendencia":
        return (
          <TabTendencia filters={filters} granularidad={filters.granularidad ?? "semana"} />
        )
    }
  })()

  return (
    <>
      <PageHeader title={title} description="Dashboard de supervisión de la operación" />
      {hasFullAccess(user!.role) && (
        <Suspense fallback={null}>
          <PendingCoordinators />
        </Suspense>
      )}
      <Suspense fallback={<div className="mb-6 h-12 animate-pulse rounded-xl bg-muted" aria-hidden="true" />}>
        <SupervisionTabs active={filters.tab} />
      </Suspense>
      <Suspense
        fallback={
          <div className="mb-6 grid animate-pulse gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-6" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-9 rounded-lg bg-muted" />
            ))}
          </div>
        }
      >
        <GlobalFilters
          filters={filters}
          paises={paises.map((p) => ({ id: p.id, name: p.name }))}
          departamentos={departamentos.map((d) => ({
            id: d.id,
            name: d.name,
            parentId: d.country_id,
          }))}
          municipios={municipios.map((m) => ({
            id: m.id,
            name: m.name,
            parentId: m.departamento_id,
          }))}
          sedes={sedes.map((s) => ({ id: s.id, name: s.name }))}
          programas={programas.map((p) => ({ id: p.id, name: p.name }))}
        />
      </Suspense>
      <div
        key={`${filters.tab}-${filters.desde}-${filters.hasta}-${filters.sedeId}-${filters.programaId}-${filters.paisId}-${filters.departamentoId}-${filters.municipioId}-${filters.granularidad}`}
      >
        <TabErrorBoundary>
          <Suspense fallback={<Skeleton />}>{content}</Suspense>
        </TabErrorBoundary>
      </div>
    </>
  )
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  if (hasFullAccess(user.role) || user.role === "COORDINADOR_PAIS") {
    const params = await searchParams
    const filters = parseSupervisionParams(params)
    return <SupervisionDashboard user={user} filters={filters} />
  }

  const data = await getDashboardData(user)
  return <GenericDashboard data={data} />
}
