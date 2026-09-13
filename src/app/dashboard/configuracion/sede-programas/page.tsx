import { redirect } from "next/navigation"
import { PageHeader } from "@/components/dashboard/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { getCurrentUser, getSedeProgramas } from "@/lib/dal"
import { hasFullAccess } from "@/types/database"
import { SedeProgramaManager } from "@/components/grupos/sede-programa-manager"

export const metadata = {
  title: "Configuración · Sedes y programas",
}

export default async function SedeProgramasPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  if (!hasFullAccess(user.role)) {
    return (
      <Card>
        <div className="p-12 text-center text-sm text-muted-foreground">
          Solo el Coordinador General o Super Administrador administra la oferta de programas por sede.
        </div>
      </Card>
    )
  }

  const { sedes, programas, pares } = await getSedeProgramas()

  return (
    <>
      <PageHeader
        title="Sedes y programas"
        description="Asocia qué programas se ofrecen en cada sede (junction sede_programas)"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Configuración", href: "/dashboard/configuracion" },
          { label: "Sedes y programas" },
        ]}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/configuracion">Volver a Configuración</Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Oferta de programas por sede</CardTitle>
        </CardHeader>
        <CardContent>
          <SedeProgramaManager sedes={sedes} programas={programas} pares={pares} />
        </CardContent>
      </Card>
    </>
  )
}