import { Loader2 } from "lucide-react"

export default function DashboardLoading() {
  return (
    <div
      className="flex min-h-[60vh] items-center justify-center"
      role="status"
      aria-label="Cargando panel de control"
    >
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <span className="sr-only">Cargando...</span>
    </div>
  )
}
