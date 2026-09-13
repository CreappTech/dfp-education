import { redirect } from "next/navigation"
import Link from "next/link"
import { PageHeader } from "@/components/dashboard/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getCurrentUser, getMisGrupos, hoyISO } from "@/lib/dal"

export const metadata = {
  title: "Mis grupos",
}

function fechaCorta(iso: string): string {
  const d = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString("es-CO", { day: "2-digit", month: "short" })
}

export default async function MisGruposPage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string }>
}) {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const sp = await searchParams
  const hoy = /^\d{4}-\d{2}-\d{2}$/.test(sp.fecha ?? "") ? (sp.fecha as string) : hoyISO()
  const grupos = await getMisGrupos(hoy)

  const vigentes = grupos.filter((g) => g.fechaInicio <= hoy)
  const proximas = grupos.filter((g) => g.fechaInicio > hoy)

  return (
    <>
      <PageHeader
        title="Mis grupos"
        description={`Grupos con sesión para hoy (${new Date(`${hoy}T12:00:00`).toLocaleDateString("es-CO", { day: "2-digit", month: "long", weekday: "long" })})`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Mis grupos" },
        ]}
      />

      <Card>
        <div className="border-b border-border p-5">
          <h3 className="text-sm font-semibold text-foreground">Asignaciones vigentes y reemplazos de hoy</h3>
        </div>
        {vigentes.length === 0 ? (
          <div className="p-12 text-center">
            <h4 className="text-base font-semibold text-foreground">Sin grupos hoy</h4>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              No tienes asignaciones vigentes ni reemplazos registrados para la fecha de hoy.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {vigentes.map((g) => (
              <li key={`${g.tipo}-${g.grupoId}`} className="flex flex-wrap items-center gap-3 p-5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{g.nombre}</p>
                  <p className="text-xs text-muted-foreground">
                    {g.programaNombre} · {g.sedeNombre}
                  </p>
                  <span
                    className={
                      "mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium " +
                      (g.tipo === "reemplazo"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800")
                    }
                  >
                    {g.tipo === "reemplazo" ? "Reemplazo hoy" : "Asignación vigente"}
                  </span>
                </div>
                <Button asChild size="sm">
                  <Link href={`/dashboard/mis-grupos/asistencia/${g.grupoId}`}>Tomar asistencia</Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {proximas.length > 0 && (
        <Card className="mt-6">
          <CardHeader className="border-b border-border">
            <CardTitle className="text-sm font-semibold">Próximas asignaciones</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y divide-border">
              {proximas.map((g) => (
                <li key={`${g.tipo}-${g.grupoId}`} className="flex flex-wrap items-center gap-3 p-5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">{g.nombre}</p>
                    <p className="text-xs text-muted-foreground">
                      {g.programaNombre} · {g.sedeNombre}
                    </p>
                    <span className="mt-1 inline-flex rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-medium text-sky-800">
                      Inicia el {fechaCorta(g.fechaInicio)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </>
  )
}