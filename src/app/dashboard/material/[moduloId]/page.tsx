import Link from "next/link"
import { redirect } from "next/navigation"
import { PageHeader } from "@/components/dashboard/page-header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getCurrentUser, getModuloDetalle, getMaterialFormData } from "@/lib/dal"
import { MaterialFormCard } from "@/components/material/crear-material"
import { MATERIAL_UNIDAD_LABELS } from "@/types/database"

export async function generateMetadata({ params }: { params: Promise<{ moduloId: string }> }) {
  const { moduloId } = await params
  const detalle = await getModuloDetalle(moduloId)
  return { title: detalle ? `Módulo · ${detalle.modulo.nombre}` : "Material" }
}

const ROLES_GESTION_MODULOS = ["SUPER_ADMIN", "COORDINADOR_GENERAL", "COORDINADOR_PROGRAMA"] as const

export default async function ModuloDetallePage({
  params,
}: {
  params: Promise<{ moduloId: string }>
}) {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const { moduloId } = await params
  const gestionaModulos = (ROLES_GESTION_MODULOS as readonly string[]).includes(user.role)
  const [detalle, formData] = await Promise.all([
    getModuloDetalle(moduloId),
    gestionaModulos ? getMaterialFormData() : Promise.resolve(null),
  ])

  if (!detalle) {
    return (
      <Card>
        <div className="p-12 text-center text-sm text-muted-foreground">
          Módulo no encontrado o sin acceso.
        </div>
      </Card>
    )
  }

  const modulosDelForm = (formData?.modulos ?? [])
    .filter((m) => m.id === moduloId)
    .map((m) => ({ id: m.id, nombre: m.nombre, programaNombre: m.programaNombre }))

  return (
    <>
      <PageHeader
        title={detalle.modulo.nombre}
        description={detalle.modulo.descripcion || `Programa ${detalle.modulo.programaNombre}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Material", href: "/dashboard/material" },
          { label: detalle.modulo.nombre },
        ]}
        action={
          gestionaModulos && modulosDelForm.length > 0 ? (
            <MaterialFormCard modulos={modulosDelForm} moduloPreselectado={moduloId} />
          ) : undefined
        }
      />

      <Card>
        <div className="border-b border-border p-5">
          <h3 className="text-sm font-semibold text-foreground">Materiales del módulo</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {detalle.materiales.length === 0
              ? "Este módulo aún no tiene materiales registrados."
              : `${detalle.materiales.length} material(es).`}
          </p>
        </div>
        {detalle.materiales.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            Sin materiales todavía.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Material</TableHead>
                <TableHead>Unidad</TableHead>
                <TableHead className="text-right">Solicitado</TableHead>
                <TableHead className="text-right">Recibido</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {detalle.materiales.map((m) => {
                const solicitado = m.sedes.reduce((s, f) => s + f.solicitado, 0)
                const recibido = m.sedes.reduce((s, f) => s + (f.recibido ?? 0), 0)
                return (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">
                      {m.nombre}
                      {m.descripcion && (
                        <span className="block text-xs font-normal text-muted-foreground">
                          {m.descripcion}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>{MATERIAL_UNIDAD_LABELS[m.unidad]}</TableCell>
                    <TableCell className="text-right">{solicitado}</TableCell>
                    <TableCell className="text-right">{recibido}</TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/dashboard/material/${detalle.modulo.id}/${m.id}`}>
                          Ver inventario
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  )
}