"use client"

import { Search, Bell, Menu, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { logoutAction } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { DashboardUser } from "@/types/database"

interface HeaderProps {
  onMenuToggle: () => void
  collapsed: boolean
  onToggleCollapse: () => void
  user: DashboardUser
}

export function Header({ onMenuToggle, collapsed, onToggleCollapse, user }: HeaderProps) {
  const initials = user.fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border bg-card px-4 sm:px-6">
      <Button
        variant="ghost"
        size="icon"
        onClick={onMenuToggle}
        className="text-muted-foreground hover:text-foreground md:hidden"
        aria-label="Abrir menú"
      >
        <Menu className="h-5 w-5" />
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onToggleCollapse}
        className="hidden md:inline-flex text-muted-foreground hover:text-foreground"
        aria-label={collapsed ? "Expandir menú" : "Colapsar menú"}
        title={collapsed ? "Expandir menú" : "Colapsar menú"}
      >
        {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
      </Button>

      <div className="relative flex-1 max-w-md hidden sm:block">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-placeholder" />
        <Input type="text" placeholder="Buscar..." className="pl-10" />
      </div>

      <div className="flex items-center gap-2 ml-auto">
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-foreground"
          aria-label="Notificaciones"
        >
          <Bell className="h-5 w-5" />
        </Button>

        <div className="hidden sm:flex items-center gap-3 border-l border-border pl-4 ml-2">
          <div className="flex items-center gap-2.5 rounded-lg p-1 -m-1 transition-colors hover:bg-muted cursor-default">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
              <span className="text-sm font-semibold text-primary">{initials}</span>
            </div>
            <div className="hidden lg:block">
              <p className="text-sm font-medium text-foreground leading-none">{user.fullName}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{user.email}</p>
            </div>
          </div>

          <form action={logoutAction}>
            <Button
              type="submit"
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:bg-red-50 hover:text-red-600"
              title="Cerrar Sesión"
              aria-label="Cerrar Sesión"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </header>
  )
}
