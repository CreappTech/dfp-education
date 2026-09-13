import Link from "next/link"
import { ArrowRight, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { getPublicRegistroData } from "@/lib/dal"

export const metadata = {
  title: "Registro",
}

export default async function RegistroLandingPage() {
  const data = await getPublicRegistroData()
  const programas = data?.programas ?? []

  return (
    <main className="flex min-h-screen flex-col bg-gradient-to-b from-[#EFF4FF] to-background">
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 sm:py-24">
        <div className="text-center">
          <span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            Programa Social DFP
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Solicita el ingreso al programa
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Diligencia el formulario de datos básicos y tu solicitud quedará en
            revisión. Un coordinador de la sede te contactará para confirmar la
            matrícula.
          </p>

          <div className="mt-8 flex justify-center gap-4">
            <Button asChild size="lg">
              <Link href="/registro/solicitud">
                Iniciar solicitud
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="mt-16 grid gap-4 sm:grid-cols-3">
          {[
            { t: "1. Registro", d: "Diligencia los datos básicos del participante." },
            { t: "2. Revisión", d: "Un coordinador valida la solicitud." },
            { t: "3. Confirmación", d: "Quedas inscrito al programa." },
          ].map((s) => (
            <Card key={s.t}>
              <CardContent className="p-5">
                <CheckCircle2 className="h-5 w-5 text-primary" />
                <h3 className="mt-3 text-sm font-semibold text-foreground">{s.t}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.d}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {programas.length > 0 ? (
          <Card className="mt-8">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold text-foreground">Programas disponibles</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {programas.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex rounded-full bg-[#EFF4FF] px-3 py-1 text-xs font-medium text-primary"
                  >
                    {p.name}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </main>
  )
}