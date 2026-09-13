import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { PageHeader } from "@/components/dashboard/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getCurrentUser, getGrupoDetalle, getTutoresDisponibles } from "@/lib/dal"
import { GrupoManager } from "@/components/grupos/grupo-manager"
import {
  GRUPO_ESTADO_LABELS,
  REEMPLAZO_MOTIVO_OPTIONS,
  type GrupoTutorMotivo,
} from "@/types/database"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ grupoId: string }>
}): Promise<Metadata> {
  const { grupoId } = await params
  const detalle = await getGrupoDetalle(grupoId)
  return { title: detalle?.grupo.nombre ? `Grupo · ${detalle.grupo.nombre}` : "Grupos" }
}

function fecha(iso: string): string {
  const d = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" })
}

export default async function GrupoDetallePage({
  params,
}: {
  params: Promise<{ grupoId: string }>
}) {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const { grupoId } = await params
  const [detalle, tutores] = await Promise.all([getGrupoDetalle(grupoId), getTutoresDisponibles()])

  if (!detalle) {
    return (
      <Card>
        <div className="p-12 text-center text-sm text-muted-foreground">
          Grupo no encontrado o sin acceso.
        </div>
      </Card>
    )
  }

  const { grupo } = detalle

  return (
    <>
      <PageHeader
        title={grupo.nombre}
        description={`${grupo.programaNombre} · ${grupo.sedeNombre} · ${GRUPO_ESTADO_LABELS[grupo.estado]}${grupo.cupo !== null ? ` · Cupo ${grupo.cupo}` : ""}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Grupos", href: "/dashboard/grupos" },
          { label: grupo.nombre },
        ]}
      />

      <GrupoManager
        grupoId={grupoId}
        estado={grupo.estado}
        cupo={grupo.cupo}
        alumnos={detalle.alumnos}
        alumnosDisponibles={detalle.alumnosDisponibles}
        tutores={tutores}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">Asignaciones de tutor</CardTitle>
          </CardHeader>
          <CardContent>
            {detalle.asignaciones.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin asignaciones registradas.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tutor</TableHead>
                    <TableHead>Desde</TableHead>
                    <TableHead>Hasta</TableHead>
                    <TableHead>Motivo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detalle.asignaciones.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">{a.tutorNombre}</TableCell>
                      <TableCell>{fecha(a.fechaInicio)}</TableCell>
                      <TableCell>{a.fechaFin ? fecha(a.fechaFin) : "Vigente"}</TableCell>
                      <TableCell>{motivoLabel(a.motivo)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">Reemplazos de tutor</CardTitle>
          </CardHeader>
          <CardContent>
            {detalle.reemplazos.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin reemplazos registrados.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Titular</TableHead>
                    <TableHead>Suplente</TableHead>
                    <TableHead>Motivo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detalle.reemplazos.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>{fecha(r.fecha)}</TableCell>
                      <TableCell>{r.tutorTitularNombre}</TableCell>
                      <TableCell>{r.tutorSuplenteNombre}</TableCell>
                      <TableCell>{reemplazoMotivoLabel(r.motivo)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}

const MOTIVO_LABELS: Record<GrupoTutorMotivo, string> = {
  rotacion_programada: "Rotación programada",
  reemplazo_extendido: "Reemplazo extendido",
  otro: "Asignación manual",
}

function motivoLabel(m: GrupoTutorMotivo): string {
  return MOTIVO_LABELS[m] ?? m
}

function reemplazoMotivoLabel(m: ReemplazoMotivo): string {
  return REEMPLAZO_MOTIVO_OPTIONS.find((o) => o.value === m)?.label ?? m
}

type ReemplazoMotivo = (typeof REEMPLAZO_MOTIVO_OPTIONS)[number]["value"]