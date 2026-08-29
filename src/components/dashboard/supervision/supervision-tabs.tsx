"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import {
  SUPERVISION_TABS,
  DEFAULT_TAB,
  type SupervisionTab,
} from "@/modules/supervision/dashboard/constants"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Users,
  UserRound,
  Filter,
  UsersRound,
  ShieldCheck,
  TrendingUp,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

const TAB_ICONS: Record<SupervisionTab, LucideIcon> = {
  resumen: LayoutDashboard,
  poblacion: Users,
  caracterizacion: UserRound,
  conversion: Filter,
  equipo: UsersRound,
  cumplimiento: ShieldCheck,
  tendencia: TrendingUp,
}

export function SupervisionTabs({ active }: { active: SupervisionTab }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const buildHref = (tab: SupervisionTab) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("tab", tab)
    // reset granularidad when leaving tendencia (defaults per tab via parser)
    const qs = params.toString()
    return `${pathname}?${qs}`
  }

  return (
    <nav
      className="mb-6 flex flex-wrap gap-1 overflow-x-auto rounded-xl bg-muted/60 p-1"
      aria-label="Tabs del dashboard de supervisión"
    >
      {SUPERVISION_TABS.map((t) => {
        const Icon = TAB_ICONS[t.key]
        const isActive = t.key === (active ?? DEFAULT_TAB)
        return (
          <Link
            key={t.key}
            href={buildHref(t.key)}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {t.label}
          </Link>
        )
      })}
    </nav>
  )
}
