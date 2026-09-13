import { redirect } from "next/navigation"
import { PageHeader } from "@/components/dashboard/page-header"
import { Card } from "@/components/ui/card"
import { getCurrentUser, getSesionDelDia, getSesionConAsistencia, hoyISO } from "@/lib/dal"
import { AbrirSesion } from "@/components/grupos/abrir-sesion"
import { AsistenciaForm } from "@/components/grupos/asistencia-form"

export const metadata = {
  title: "Asistencia",
}

export default async function AsistenciaPage({
  params,
  searchParams,
}: {
  params: Promise<{ grupoId: string }>
  searchParams: Promise<{ fecha?: string }>
}) {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const { grupoId } = await params
  const sp = await searchParams
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(sp.fecha ?? "") ? (sp.fecha as string) : hoyISO()

  const sesion = await getSesionDelDia(grupoId, fecha)
  const data = sesion ? await getSesionConAsistencia(sesion.id) : null

  return (
    <>
      <PageHeader
        title="Asistencia del día"
        description={`Sesión de ${new Date(`${fecha}T12:00:00`).toLocaleDateString("es-CO", { day: "2-digit", month: "long" })}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Mis grupos", href: "/dashboard/mis-grupos" },
          { label: "Asistencia" },
        ]}
      />

      <Card>
        <div className="border-b border-border p-5">
          <h3 className="text-sm font-semibold text-foreground">Sesión del día</h3>
        </div>
        {data ? (
          <div className="p-6">
            <AsistenciaForm
              sesionId={data.sesion.id}
              grupoNombre={data.grupoNombre}
              fecha={data.sesion.fecha}
              alumnos={data.alumnos}
              asistencias={data.asistencias}
            />
          </div>
        ) : (
          <div className="p-6">
            <AbrirSesion grupoId={grupoId} />
          </div>
        )}
      </Card>
    </>
  )
}