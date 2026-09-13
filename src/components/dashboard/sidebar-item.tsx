"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface SidebarItemProps {
  href: string
  icon: LucideIcon
  label: string
  isActive?: boolean
  onClick?: () => void
  collapsed?: boolean
}

export function SidebarItem({ href, icon: Icon, label, isActive, onClick, collapsed = false }: SidebarItemProps) {
  const pathname = usePathname()
  const active = isActive ?? pathname === href

  return (
    <Link
      href={href}
      onClick={onClick}
      title={label}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 pointer-coarse:min-h-11",
        collapsed ? "md:justify-center" : "md:justify-start",
        active
          ? "bg-sidebar-active-bg text-sidebar-active-text border-l-[3px] border-primary"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2 : 1.5} />
      <span className={cn("inline", collapsed && "md:hidden")}>{label}</span>
    </Link>
  )
}
