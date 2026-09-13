import { getPublicRegistroData } from "@/lib/dal"
import { SolicitudForm } from "@/components/estudiantes/solicitud-form"
import { Card } from "@/components/ui/card"

export const metadata = {
  title: "Solicitud de registro",
}

export default async function SolicitudPublicaPage({
  searchParams,
}: {
  searchParams: Promise<{ sede?: string }>
}) {
  const data = await getPublicRegistroData()

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <Card className="max-w-md p-8 text-center">
          <h1 className="text-lg font-semibold text-foreground">No es posible registrarse ahora</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            El catálogo del programa está temporalmente no disponible. Intenta de nuevo más tarde.
          </p>
        </Card>
      </main>
    )
  }

  const { sede } = await searchParams

  return (
    <main className="flex min-h-screen flex-col bg-gradient-to-b from-[#EFF4FF] to-background">
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:py-14">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Solicitud de ingreso
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Diligencia los datos del participante. Los campos marcados con * son obligatorios.
          </p>
        </div>

        {data.sedes.length === 0 ? (
          <Card className="p-8 text-center">
            <h2 className="text-base font-semibold text-foreground">Aún no hay sedes disponibles</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Estamos adecuando las sedes de inscripción. Vuelve a intentarlo próximamente.
            </p>
          </Card>
        ) : (
          <Card className="p-5 sm:p-6">
            <SolicitudForm
              mode="publica"
              sedes={data.sedes}
              programas={data.programas}
              territorio={data.territorio}
              consentimientoVersion={data.consentimientoVersion}
              defaultSedeId={sede}
            />
          </Card>
        )}
      </div>
    </main>
  )
}