import { redirect } from "next/navigation"
import { PageHeader } from "@/components/dashboard/page-header"
import { Card } from "@/components/ui/card"
import { getCurrentUser, getSolicitudFormData } from "@/lib/dal"
import { SolicitudForm } from "@/components/estudiantes/solicitud-form"

export const metadata = {
  title: "Nuevo estudiante",
}

export default async function NuevoEstudiantePage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const data = await getSolicitudFormData()
  if (!data || !data.canRegistrar) redirect("/dashboard/estudiantes")

  return (
    <>
      <PageHeader
        title="Nuevo Estudiante"
        description="Registro de solicitud de ingreso al programa (Formulario 1)"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Estudiantes", href: "/dashboard/estudiantes" },
          { label: "Nuevo Estudiante" },
        ]}
      />

      <Card className="p-5 sm:p-6">
        <SolicitudForm
          mode="interna"
          sedes={data.sedes}
          programas={data.programas}
          territorio={data.territorio}
          consentimientoVersion={data.consentimientoVersion}
          titulo="Solicitud de ingreso"
          subtitle="Los consentimientos quedan firmados con la versión correspondiente a la fecha de registro."
        />
      </Card>
    </>
  )
}