import Link from "next/link"
import { redirect } from "next/navigation"
import { Boxes, ClipboardCheck } from "lucide-react"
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
import { getCurrentUser, getModulosList, getMaterialFormData } from "@/lib/dal"
import { ModuloFormCard } from "@/components/material/crear-modulo"

export const metadata = {
  title: "Material",
}

const ROLES_GESTION_MODULOS = ["SUPER_ADMIN", "COORDINADOR_GENERAL", "COORDINADOR_PROGRAMA"] as const

export default async function MaterialPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  if (user.role === "TUTOR_GRUPO") {
    return (
      <>
        <PageHeader
          title="Material"
          description="Distribución de recursos didácticos a tus estudiantes"
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Material" },
          ]}
        />
        <Card>
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <Boxes className="h-10 w-10 text-muted-foreground" />
            <h3 className="text-base font-semibold text-foreground">
              Registro de entregas de material
            </h3>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Selecciona un grupo y un material para marcar a cada estudiante si recibió o no su
              material, indicando el motivo cuando no fue posible la entrega.
            </p>
            <Button asChild className="mt-2">
              <Link href="/dashboard/material/distribucion">
                <ClipboardCheck className="mr-2 h-4 w-4" />
                Ir a distribución
              </Link>
            </Button>
          </div>
        </Card>
      </>
    )
  }

  const gestionaModulos = (ROLES_GESTION_MODULOS as readonly string[]).includes(user.role)
  const [modulos, formData] = await Promise.all([
    getModulosList(),
    gestionaModulos ? getMaterialFormData() : Promise.resolve(null),
  ])

  return (
    <>
      <PageHeader
        title="Material"
        description="Módulos y recursos didácticos del programa"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Material" },
        ]}
        action={
          gestionaModulos && formData ? <ModuloFormCard programas={formData.programas} /> : undefined
        }
      />

      <Card>
        <div className="border-b border-border p-5">
          <h3 className="text-sm font-semibold text-foreground">Módulos de tu alcance</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {modulos.length === 0
              ? "Aún no hay módulos registrados. Crea el primero."
              : `${modulos.length} módulo(s).`}
          </p>
        </div>
        {modulos.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            Sin módulos registrados todavía.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Módulo</TableHead>
                <TableHead>Programa</TableHead>
                <TableHead className="text-right">Orden</TableHead>
                <TableHead className="text-right">Materiales</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {modulos.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.nombre}</TableCell>
                  <TableCell>{m.programaNombre}</TableCell>
                  <TableCell className="text-right">{m.orden}</TableCell>
                  <TableCell className="text-right">
                    {m.materiales === 0 ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      m.materiales
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/dashboard/material/${m.id}`}>Ver detalle</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  )
}