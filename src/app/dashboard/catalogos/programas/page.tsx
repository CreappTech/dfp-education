import { redirect } from "next/navigation"
import { PageHeader } from "@/components/dashboard/page-header"
import { getCurrentUser, getProgramasCatalogo } from "@/lib/dal"
import { hasFullAccess } from "@/types/database"
import { ProgramasContent } from "@/components/catalogos/programas-content"

export const metadata = {
  title: "Programas",
}

export default async function CatalogProgramasPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  if (!hasFullAccess(user.role)) redirect("/dashboard")

  const programas = await getProgramasCatalogo()

  return (
    <>
      <PageHeader
        title="Programas"
        description="Catálogo de programas del DFP (gestión completa)"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Catálogos", href: "/dashboard/catalogos/sedes" },
          { label: "Programas" },
        ]}
      />

      <ProgramasContent programas={programas} />
    </>
  )
}