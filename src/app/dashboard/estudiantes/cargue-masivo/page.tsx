import { redirect } from "next/navigation"
import { PageHeader } from "@/components/dashboard/page-header"
import { getCurrentUser } from "@/lib/dal"
import { puedeRegistrar } from "@/lib/dal/solicitudes"
import { CargueMasivoForm } from "@/components/estudiantes/cargue-masivo-form"

export const metadata = {
  title: "Cargue masivo",
}

export default async function CargueMasivoPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  if (!puedeRegistrar(user.role)) redirect("/dashboard/estudiantes")

  return (
    <>
      <PageHeader
        title="Cargue masivo de estudiantes"
        description="Registra varias solicitudes de ingreso de una sola vez desde un archivo CSV"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Estudiantes", href: "/dashboard/estudiantes" },
          { label: "Cargue masivo" },
        ]}
      />

      <CargueMasivoForm />
    </>
  )
}