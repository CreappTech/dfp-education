import { redirect } from "next/navigation"
import { PageHeader } from "@/components/dashboard/page-header"
import { getCurrentUser, getSedesCatalogo, getSedeFormOptions } from "@/lib/dal"
import { hasFullAccess } from "@/types/database"
import { SedesContent } from "@/components/catalogos/sedes-content"

export const metadata = {
  title: "Sedes",
}

export default async function SedesPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  if (!hasFullAccess(user.role)) redirect("/dashboard")

  const [sedes, options] = await Promise.all([getSedesCatalogo(), getSedeFormOptions()])

  return (
    <>
      <PageHeader
        title="Sedes"
        description="Sedes operativas del programa, vinculadas a ciudad / municipio (barrio opcional como texto libre)"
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