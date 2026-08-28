import { PageHeader } from "@/components/dashboard/page-header"
import { Card } from "@/components/ui/card"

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
      </div>
    </>
  )
}
