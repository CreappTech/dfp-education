import { PageHeader } from "@/components/dashboard/page-header"
import { Card } from "@/components/ui/card"

export default function PerfilLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <PageHeader
        title="Mi Perfil"
        description="Información personal y preferencias de cuenta"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Mi Perfil" },
        ]}
      />
      <Card className="h-[280px]" />
      <Card className="h-[200px]" />
      <Card className="h-[160px]" />
    </div>
  )
}