import { redirect } from "next/navigation"
import Link from "next/link"
import { PageHeader } from "@/components/dashboard/page-header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { getCurrentUser, getGruposFormData, getGruposList } from "@/lib/dal"
import { GrupoFormCard } from "@/components/grupos/crear-grupo"
import { EliminarGrupoButton } from "@/components/grupos/eliminar-grupo"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { GRUPO_ESTADO_LABELS } from "@/types/database"

export const metadata = {
  title: "Grupos",
}

export default async function GruposPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const esCoordinador =
    user.role === "SUPER_ADMIN" ||
    user.role === "COORDINADOR_GENERAL" ||
    user.role === "COORDINADOR_PROGRAMA"
  if (!esCoordinador) {
    return (
      <Card>
        <div className="p-12 text-center">
          <h3 className="text-base font-semibold text-foreground">Grupos</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Tu rol no gestiona la creación de grupos ni la rotación de tutores.
            Accede a &quot;Mis Grupos&quot; para ver las sesiones que tienes asignadas.
          </p>
        </div>
      </Card>
    )
  }

  const [grupos, formData] = await Promise.all([getGruposList(), getGruposFormData()])

  return (
    <>
      <PageHeader
        title="Grupos"
        description="Gestión de grupos y asignación de alumnos"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Grupos" },
        ]}
        action={<GrupoFormCard sedes={formData.sedes} programas={formData.programas} />}
      />

      <Card>
        <div className="border-b border-border p-5">
          <h3 className="text-sm font-semibold text-foreground">Grupos de tu alcance</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {grupos.length === 0
              ? "Aún no hay grupos en tu programa. Crea el primero."
              : `${grupos.length} grupo(s).`}
          </p>
        </div>
        {grupos.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            Sin grupos registrados todavía.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Programa</TableHead>
                <TableHead>Sede</TableHead>
                <TableHead className="text-right">Ocupación</TableHead>
                <TableHead>Tutor actual</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {grupos.map((g) => (
                <TableRow key={g.id}>
                  <TableCell className="font-medium">{g.nombre}</TableCell>
                  <TableCell>{g.programaNombre}</TableCell>
                  <TableCell>{g.sedeNombre}</TableCell>
                  <TableCell className="text-right">
                    {g.cupo !== null ? (
                      <span
                        title={`${g.alumnosActivos} de ${g.cupo} alumnos`}
                        className={g.alumnosActivos >= g.cupo ? "font-semibold text-amber-700" : undefined}
                      >
                        {g.alumnosActivos} / {g.cupo}
                      </span>
                    ) : (
                      g.alumnosActivos
                    )}
                  </TableCell>
                  <TableCell>{g.tutorActualNombre ?? "—"}</TableCell>
                  <TableCell>
                    <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                      {GRUPO_ESTADO_LABELS[g.estado]}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/dashboard/grupos/${g.id}`}>Ver detalle</Link>
                      </Button>
                      <EliminarGrupoButton grupoId={g.id} nombre={g.nombre} />
                    </div>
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