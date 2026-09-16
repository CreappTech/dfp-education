import { redirect } from "next/navigation"
import { AlertTriangle, PackagePlus } from "lucide-react"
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
import { getCurrentUser, getMaterialDetalle, getMaterialFormData } from "@/lib/dal"
import { SolicitarMaterialButton } from "@/components/material/solicitar-material"
import { RecibirMaterialDialog } from "@/components/material/recibir-material"
import { INVENTARIO_ESTADO_LABELS, MATERIAL_UNIDAD_LABELS } from "@/types/database"

export async function generateMetadata({ params }: { params: Promise<{ materialId: string }> }) {
  const { materialId } = await params
  const detalle = await getMaterialDetalle(materialId)
  return { title: detalle ? `Material · ${detalle.material.nombre}` : "Material" }
}

const ROLES_INVENTARIO = [
  "SUPER_ADMIN",
  "COORDINADOR_GENERAL",
  "COORDINADOR_PROGRAMA",
  "COORDINADOR_PAIS",
  "COORDINADOR_SEDE",
] as const

export default async function MaterialDetallePage({
  params,
}: {
  params: Promise<{ materialId: string }>
}) {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const { materialId } = await params
  const gestionaInventario = (ROLES_INVENTARIO as readonly string[]).includes(user.role)
  const [detalle, formData] = await Promise.all([
    getMaterialDetalle(materialId),
    gestionaInventario ? getMaterialFormData() : Promise.resolve(null),
  ])

  if (!detalle) {
    return (
      <Card>
        <div className="p-12 text-center text-sm text-muted-foreground">
          Material no encontrado o sin acceso.
        </div>
      </Card>
    )
  }

  const t = detalle.totales
  const sedes = formData?.sedes ?? []

  return (
    <>
      <PageHeader
        title={detalle.material.nombre}
        description={`${detalle.material.moduloNombre} · ${detalle.material.programaNombre} · ${MATERIAL_UNIDAD_LABELS[detalle.material.unidad]}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Material", href: "/dashboard/material" },
          { label: detalle.material.moduloNombre, href: `/dashboard/material/${detalle.material.moduloId}` },
          { label: detalle.material.nombre },
        ]}
      />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Solicitado</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold tracking-tight">{t.solicitado}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Recibido</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold tracking-tight">{t.recibido}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Estudiantes activos</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold tracking-tight">{t.estudiantes}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Material entregado</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold tracking-tight text-emerald-700">
            {t.entregado}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Faltante por entregar</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold tracking-tight text-amber-700">
            {Math.max(0, t.estudiantes - t.entregado)}
          </CardContent>
        </Card>
      </div>

      {detalle.filasSede.length === 0 ? (
        <Card>
          <div className="p-12 text-center text-sm text-muted-foreground">
            Este material aún no tiene stock ni estudiantes activos en tu alcance.
          </div>
        </Card>
      ) : (
        <Card>
          <div className="border-b border-border p-5">
            <h3 className="text-sm font-semibold text-foreground">Stock por sede</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Solicitud, recepción y distribución del material por sede.
            </p>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sede</TableHead>
                <TableHead className="text-right">Estudiantes</TableHead>
                <TableHead className="text-right">Solicitado</TableHead>
                <TableHead className="text-right">Recibido</TableHead>
                <TableHead className="text-right">Entregado</TableHead>
                <TableHead className="text-right">Faltante</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {detalle.filasSede.map((s) => (
                <TableRow key={s.sedeId}>
                  <TableCell className="font-medium">{s.sedeNombre}</TableCell>
                  <TableCell className="text-right">{s.estudiantes}</TableCell>
                  <TableCell className="text-right">{s.solicitado}</TableCell>
                  <TableCell className="text-right">{s.recibido ?? "—"}</TableCell>
                  <TableCell className="text-right">{s.entregados}</TableCell>
                  <TableCell className="text-right">
                    {s.faltantes > 0 ? (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {s.faltantes}
                      </span>
                    ) : (
                      <span className="text-emerald-700">0</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {s.estado ? (
                      <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                        {INVENTARIO_ESTADO_LABELS[s.estado]}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <PackagePlus className="h-3.5 w-3.5" /> Sin solicitud
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {s.estudiantes > 0 && gestionaInventario && s.recibido !== null && s.solicitado > 0 && s.inventarioId ? (
                      <RecibirMaterialDialog
                        inventarioId={s.inventarioId}
                        materialNombre={detalle.material.nombre}
                        sedeNombre={s.sedeNombre}
                        solicitado={s.solicitado}
                        recibido={s.recibido}
                      />
                    ) : gestionaInventario && s.estudiantes > 0 ? (
                      <SolicitarMaterialButton
                        materialId={materialId}
                        materialNombre={detalle.material.nombre}
                        sedes={sedes}
                      />
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </>
  )
}