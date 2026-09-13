import { PageHeader } from "@/components/dashboard/page-header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"

export const metadata = {
  title: "Configuración",
}

export default function ConfiguracionPage() {
  return (
    <>
      <PageHeader
        title="Configuración"
        description="Ajustes generales del sistema"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Configuración" },
        ]}
      />

      <div className="space-y-6">
        {[
          { title: "General", description: "Nombre del sistema, idioma, zona horaria" },
          { title: "Notificaciones", description: "Configuración de alertas y correos" },
          { title: "Seguridad", description: "Contraseñas, sesiones, autenticación" },
          { title: "Integraciones", description: "Conexiones con servicios externos" },
        ].map((section) => (
          <Card key={section.title} className="p-6">
            <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
            <p className="text-xs text-muted-foreground mt-1">{section.description}</p>
            <div className="mt-4 h-8 w-full max-w-xs rounded-lg bg-muted" />
          </Card>
        ))}

        <Card className="p-6">
          <h3 className="text-sm font-semibold text-foreground">Sedes y programas</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Junción sede ↔ programa: define qué programas se ofrecen en cada sede (solo Coordinador General).
          </p>
          <div className="mt-4">
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/configuracion/sede-programas">Administrar oferta por sede</Link>
            </Button>
          </div>
        </Card>
      </div>
    </>
  )
}
