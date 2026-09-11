"use client"

import { useState } from "react"
import { Sidebar } from "@/components/dashboard/sidebar"
import { Header } from "@/components/dashboard/header"
import type { DashboardUser } from "@/types/database"

interface DashboardShellProps {
  children: React.ReactNode
  user: DashboardUser
  contextLabels: Record<string, string>
}

export function DashboardShell({ children, user, contextLabels }: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        user={user}
        contextLabels={contextLabels}
      />

      <div className="flex flex-1 flex-col md:ml-16 lg:ml-64">
        <Header onMenuToggle={() => setSidebarOpen(!sidebarOpen)} user={user} />

        <main className="flex-1 overflow-y-auto bg-background p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}