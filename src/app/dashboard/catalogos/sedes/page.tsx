import { redirect } from "next/navigation"
import { PageHeader } from "@/components/dashboard/page-header"
import { getCurrentUser, getSedesCatalogo, getSedeFormOptions } from "@/lib/dal"
import { SedesContent } from "@/components/catalogos/sedes-content"

export default async function SedesPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  if (user.role !== "COORDINADOR_GENERAL") redirect("/dashboard")

  const [sedes, options] = await Promise.all([getSedesCatalogo(), getSedeFormOptions()])

  return (
    <>
      <PageHeader
        title="Sedes"
        description="Sedes operativas del programa, vinculadas a ciudad / municipio (y barrio)"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Catálogos" },
          { label: "Sedes" },
        ]}
      />

      <SedesContent sedes={sedes} options={options} />
    </>
  )
}