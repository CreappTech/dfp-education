import { redirect } from "next/navigation"
import { BookOpen } from "lucide-react"
import { PageHeader } from "@/components/dashboard/page-header"
import { getCurrentUser, getProgramasCatalogo } from "@/lib/dal"

export const metadata = {
  title: "Programas",
}

export default async function ProgramasPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const programas = (await getProgramasCatalogo()).filter((p) => p.is_active)

  return (
    <>
      <PageHeader
        title="Programas"
        description="Programas y cursos disponibles en el sistema"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Programas" },
        ]}
      />

      {programas.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay programas activos.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {programas.map((p) => (
            <div
              key={p.id}
              className="rounded-xl bg-card p-6 shadow-[0_1px_3px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 mb-4">
                <BookOpen className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">{p.name}</h3>
              {p.description && (
                <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  )
}