import { redirect } from "next/navigation"
import { PageHeader } from "@/components/dashboard/page-header"
import { Card } from "@/components/ui/card"
import {
  getCurrentUser,
  getGruposFormData,
  getGruposDeMiPrograma,
  getTutoresDisponibles,
  getAsignacionesVigentes,
  getCiclosRotacionMiPrograma,
} from "@/lib/dal"
import { PlaneacionManager } from "@/components/grupos/planeacion-manager"

export const metadata = {
  title: "Planeación de clases",
}

export default async function PlaneacionPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const esCoordinador =
    user.role === "SUPER_ADMIN" ||
    user.role === "COORDINADOR_GENERAL" ||
    user.role === "COORDINADOR_PROGRAMA"
  if (!esCoordinador) {
    return (
      <Card>
        <div className="p-12 text-center text-sm text-muted-foreground">
          Tu rol no puede planear clases ni configurar rotaciones de tutores.
        </div>
      </Card>
    )
  }

  const [formData, tutores, grupos, asignaciones, ciclos] = await Promise.all([
    getGruposFormData(),
    getTutoresDisponibles(),
    getGruposDeMiPrograma(),
    getAsignacionesVigentes(),
    getCiclosRotacionMiPrograma(),
  ])

  return (
    <>
      <PageHeader
        title="Planeación de clases"
        description="Asigna tutores a los grupos y configura la rotación"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Planeación de clases" },
        ]}
      />
      <PlaneacionManager
        tutores={tutores}
        grupos={grupos}
        programas={formData.programas}
        asignaciones={asignaciones}
        ciclos={ciclos}
        programaIdPorDefecto={user.programaId}
      />
    </>
  )
}