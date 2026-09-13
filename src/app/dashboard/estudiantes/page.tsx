import { redirect } from "next/navigation"
import Link from "next/link"
import { PageHeader } from "@/components/dashboard/page-header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  getCurrentUser,
  getSedesParaBandeja,
  getSolicitudesBandeja,
  puedeRegistrar,
} from "@/lib/dal"
import { BandejaSolicitudes } from "@/components/estudiantes/bandeja-solicitudes"
import type { SolicitudEstado } from "@/types/database"

export const metadata = {
  title: "Estudiantes",
}

export default async function EstudiantesPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string; sede?: string }>
}) {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const gestiona = [
    "SUPER_ADMIN",
    "COORDINADOR_GENERAL",
    "COORDINADOR_PAIS",
    "COORDINADOR_SEDE",
    "COORDINADOR_PROGRAMA",
  ].includes(user.role)

  if (!gestiona) {
    return (
      <Card>
        <div className="p-12 text-center">
          <h3 className="text-base font-semibold text-foreground">Solicitudes de ingreso</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Tu rol no gestiona la bandeja de aprobaciones, pero puedes registrar
            nuevas solicitudes de ingreso.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {puedeRegistrar(user.role) ? (
              <Button asChild variant="outline">
                <Link href="/dashboard/estudiantes/cargue-masivo">Cargue masivo</Link>
              </Button>
            ) : null}
            <Button asChild>
              <Link href="/dashboard/estudiantes/nuevo">+ Nuevo Estudiante</Link>
            </Button>
          </div>
        </div>
      </Card>
    )
  }

  const { estado, sede } = await searchParams
  const filtrosEstado: SolicitudEstado | undefined = ["pendiente", "confirmado", "rechazado"].includes(
    estado ?? ""
  )
    ? (estado as SolicitudEstado)
    : undefined

  const [solicitudes, sedes] = await Promise.all([
    getSolicitudesBandeja({ estado: filtrosEstado, sedeId: sede }),
    getSedesParaBandeja(),
  ])

  return (
    <>
      <PageHeader
        title="Estudiantes"
        description="Bandeja de solicitudes de ingreso (Formulario 1)"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Estudiantes" },
        ]}
      />

      <Card>
        <div className="border-b border-border p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Solicitudes de ingreso</h3>
            <div className="flex flex-wrap items-center gap-2">
              {puedeRegistrar(user.role) ? (
                <Button asChild variant="outline">
                  <Link href="/dashboard/estudiantes/cargue-masivo">Cargue masivo</Link>
                </Button>
              ) : null}
              <Button asChild>
                <Link href="/dashboard/estudiantes/nuevo">+ Nuevo Estudiante</Link>
              </Button>
            </div>
          </div>
        </div>
        <BandejaSolicitudes
          solicitudes={solicitudes}
          sedes={sedes}
          estado={estado}
          sedeId={sede}
        />
      </Card>
    </>
  )
}