"use client"

import { useState } from "react"
import { Sidebar } from "@/components/dashboard/sidebar"
import { Header } from "@/components/dashboard/header"
import { cn } from "@/lib/utils"
import type { DashboardUser } from "@/types/database"

interface DashboardShellProps {
  children: React.ReactNode
  user: DashboardUser
  contextLabels: Record<string, string>
}

export function DashboardShell({ children, user, contextLabels }: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === "undefined") return false
    try {
      return localStorage.getItem("dfp-sidebar-collapsed") === "true"
    } catch {
      return false
    }
  })

  function toggleCollapsed() {
    setCollapsed((c) => {
      const next = !c
      try {
        localStorage.setItem("dfp-sidebar-collapsed", String(next))
      } catch {
        /* noop */
      }
      return next
    })
  }

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
        user={user}
        contextLabels={contextLabels}
      />

      <div className={cn("flex flex-1 flex-col", collapsed ? "md:ml-16" : "md:ml-64")}>
        <Header
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapsed}
          user={user}
        />

        <main className="flex-1 overflow-y-auto bg-background p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}