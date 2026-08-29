import { Card, CardContent } from "@/components/ui/card"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface KpiCardProps {
  title: string
  value: string | number
  description?: string
  icon?: LucideIcon
  alert?: boolean
}

export function KpiCard({ title, value, description, icon: Icon, alert }: KpiCardProps) {
  return (
    <Card className={cn("p-5", alert && "border-red-200 bg-red-50")}>
      <CardContent className="p-0">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold tracking-tight text-foreground">{value}</p>
            {description && (
              <p className={cn("text-xs", alert ? "text-red-600 font-medium" : "text-muted-foreground")}>
                {description}
              </p>
            )}
          </div>
          {Icon && (
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-lg",
                alert ? "bg-red-100" : "bg-primary-soft"
              )}
            >
              <Icon className={cn("h-5 w-5", alert ? "text-red-600" : "text-primary")} />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
