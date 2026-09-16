import { redirect } from "next/navigation"
import { PageHeader } from "@/components/dashboard/page-header"
import { Card } from "@/components/ui/card"
import { getCurrentUser, getGruposDelTutor, getMaterialesDelTutor, getDistribucionDetalle } from "@/lib/dal"
import { DistribucionSelector } from "@/components/material/distribucion-selector"
import { DistribucionChecklist } from "@/components/material/distribucion-checklist"

export const metadata = {
  title: "Distribución de material",
}

export default async function DistribucionPage({
  searchParams,
}: {
  searchParams: Promise<{ grupo?: string; material?: string }>
}) {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  if (user.role !== "TUTOR_GRUPO") {
    return (
      <Card>
        <div className="p-12 text-center">
          <h3 className="text-base font-semibold text-foreground">Distribución de material</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Solo los tutores de grupo registran la entrega de material a los estudiantes.
            Los coordinadores gestionan el inventario desde el módulo de Material.
          </p>
        </div>
      </Card>
    )
  }

  const { grupo, material } = await searchParams
  const [grupos, materiales] = await Promise.all([getGruposDelTutor(), getMaterialesDelTutor()])

  if (grupo && material) {
    const detalle = await getDistribucionDetalle(grupo, material)
    if (!detalle) {
      return (
        <>
          <PageHeader
            title="Distribución de material"
            description="Registro de entrega de recursos didácticos por estudiante"
            breadcrumbs={[
              { label: "Dashboard", href: "/dashboard" },
              { label: "Material", href: "/dashboard/material" },
              { label: "Distribución" },
            ]}
          />
          <Card>
            <div className="p-12 text-center text-sm text-muted-foreground">
              No se encontró el grupo o el material seleccionado, o no tienes acceso a él.
            </div>
          </Card>
        </>
      )
    }

    return (
      <>
        <PageHeader
          title="Distribución de material"
          description="Registro de entrega de recursos didácticos por estudiante"
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Material", href: "/dashboard/material" },
            { label: "Distribución" },
          ]}
        />
        <DistribucionChecklist
          grupoNombre={detalle.grupo.nombre}
          sedeNombre={detalle.grupo.sedeNombre}
          materialNombre={detalle.material.nombre}
          materialUnidad={detalle.material.unidad}
          moduloNombre={detalle.material.moduloNombre}
          inventarioSedeId={detalle.inventarioSedeId}
          stockSolicitado={detalle.stockSolicitado}
          stockRecibido={detalle.stockRecibido}
          estudiantes={detalle.estudiantes.map((e) => ({
            alumnoId: e.alumnoId,
            nombres: e.nombres,
            apellidos: e.apellidos,
            entregado: e.entregado,
            motivoNoEntrega: e.motivoNoEntrega,
            notas: e.notas,
          }))}
        />
        <div className="mt-4">
          <DistribucionSelector grupos={grupos} materiales={materiales} />
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Distribución de material"
        description="Registro de entrega de recursos didácticos por estudiante"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Material", href: "/dashboard/material" },
          { label: "Distribución" },
        ]}
      />
      <DistribucionSelector grupos={grupos} materiales={materiales} />
    </>
  )
}