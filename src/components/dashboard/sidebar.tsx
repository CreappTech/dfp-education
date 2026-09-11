"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  BookOpen,
  BarChart3,
  Settings,
  User,
  UserCog,
  ChevronDown,
  LogOut,
  X,
  ClipboardList,
  Map,
  Building2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { SidebarItem } from "./sidebar-item"
import { ContextSwitcher } from "./context-switcher"
import { logoutAction } from "@/lib/auth"
import type { DashboardUser, UserRole } from "@/types/database"
import { ROLE_LABELS, ROLE_COLORS } from "@/types/database"

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
  user: DashboardUser
  contextLabels: Record<string, string>
}

// Navigation sections per role
const getNavSections = (role: UserRole) => {
  const base = [
    {
      label: null,
      items: [
        { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
      ],
    },
  ]

  switch (role) {
    case "COORDINADOR_GENERAL":
      return [
        {
          label: null,
          items: [
            { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
          ],
        },
        {
          label: "Gestión",
          items: [
            { href: "/dashboard/estudiantes", icon: Users, label: "Estudiantes" },
            { href: "/dashboard/seguimiento", icon: BarChart3, label: "Seguimiento" },
          ],
        },
        {
          label: "Catálogos",
          items: [
            { href: "/catalogo/territorio", icon: Map, label: "Territorio" },
            { href: "/dashboard/catalogos/sedes", icon: Building2, label: "Sedes" },
            { href: "/dashboard/catalogos/programas", icon: BookOpen, label: "Programas" },
          ],
        },
        {
          label: "Sistema",
          items: [
            { href: "/dashboard/configuracion", icon: Settings, label: "Configuración" },
            { href: "/usuarios", icon: UserCog, label: "Usuarios" },
            { href: "/perfil", icon: User, label: "Mi Perfil" },
          ],
        },
      ]

    case "COORDINADOR_PAIS":
      return [
        {
          label: null,
          items: [
            { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
          ],
        },
        {
          label: "Gestión",
          items: [
            { href: "/dashboard/estudiantes", icon: Users, label: "Estudiantes" },
            { href: "/dashboard/programas", icon: BookOpen, label: "Programas" },
            { href: "/dashboard/seguimiento", icon: BarChart3, label: "Seguimiento" },
          ],
        },
        {
          label: "Sistema",
          items: [
            { href: "/perfil", icon: User, label: "Mi Perfil" },
          ],
        },
      ]

    case "COORDINADOR_SEDE":
      return [
        ...base,
        {
          label: "Gestión",
          items: [
            { href: "/dashboard/estudiantes", icon: Users, label: "Estudiantes" },
            { href: "/dashboard/programas", icon: BookOpen, label: "Programas" },
            { href: "/dashboard/seguimiento", icon: BarChart3, label: "Seguimiento" },
          ],
        },
        {
          label: "Sistema",
          items: [
            { href: "/perfil", icon: User, label: "Mi Perfil" },
          ],
        },
      ]

    case "TUTOR_GRUPO":
      return [
        ...base,
        {
          label: "Mis Grupos",
          items: [
            { href: "/dashboard/estudiantes", icon: Users, label: "Mis Estudiantes" },
            { href: "/dashboard/seguimiento", icon: ClipboardList, label: "Registro Asistencia" },
          ],
        },
        {
          label: "Sistema",
          items: [
            { href: "/perfil", icon: User, label: "Mi Perfil" },
          ],
        },
      ]

    case "COORDINADOR_PROGRAMA":
      return [
        ...base,
        {
          label: "Gestión",
          items: [
            { href: "/dashboard/estudiantes", icon: Users, label: "Estudiantes" },
            { href: "/dashboard/seguimiento", icon: BarChart3, label: "Seguimiento" },
          ],
        },
        {
          label: "Sistema",
          items: [
            { href: "/perfil", icon: User, label: "Mi Perfil" },
          ],
        },
      ]

    default:
      return base
  }
}

function CollapsibleSection({
  label,
  children,
  defaultOpen = false,
}: {
  label: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const hasActiveChild = defaultOpen

  return (
    <div>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors pointer-coarse:min-h-11",
          "md:justify-center lg:justify-start",
          hasActiveChild
            ? "text-foreground"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <span className="hidden uppercase tracking-wider text-xs lg:inline">{label}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 transition-transform duration-200 md:hidden lg:block",
            isOpen && "rotate-180"
          )}
        />
      </button>
      {isOpen && (
        <div className="mt-1 space-y-0.5 md:pl-0 lg:pl-2">
          {children}
        </div>
      )}
    </div>
  )
}

export function Sidebar({ isOpen, onClose, user, contextLabels }: SidebarProps) {
  const pathname = usePathname()
  const navSections = getNavSections(user.role)

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-sidebar transition-all duration-300 md:w-16 md:translate-x-0 lg:w-64",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between border-b border-border px-5 md:justify-center md:px-0 lg:justify-start lg:px-5">
          <Link href="/dashboard" className="flex items-center gap-3">
            <Image
              src="/brand/logo-dfp.png"
              alt="Logo DFP"
              width={32}
              height={32}
              className="object-contain"
            />
            <span className="hidden text-lg font-bold text-foreground tracking-tight lg:inline">
              DFP
            </span>
          </Link>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:text-foreground md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User info */}
        <div className="border-b border-border px-5 py-4 md:hidden lg:block">
          <p className="text-sm font-medium text-foreground truncate">{user.fullName}</p>
          <div className="mt-1 flex items-center gap-2">
            <span className={cn(
              "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium",
              ROLE_COLORS[user.role]
            )}>
              {ROLE_LABELS[user.role]}
            </span>
          </div>
        </div>

        {/* Active context switcher (multi-role) */}
        <div className="md:hidden lg:block">
          <ContextSwitcher
            memberships={user.memberships}
            activeMembershipId={user.activeMembershipId}
            labels={contextLabels}
          />
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navSections.map((section) =>
            section.label ? (
              <CollapsibleSection
                key={section.label}
                label={section.label}
                defaultOpen={section.items.some((item) =>
                  pathname.startsWith(item.href)
                )}
              >
                {section.items.map((item) => (
                  <SidebarItem
                    key={item.href}
                    href={item.href}
                    icon={item.icon}
                    label={item.label}
                    onClick={onClose}
                  />
                ))}
              </CollapsibleSection>
            ) : (
              section.items.map((item) => (
                <SidebarItem
                  key={item.href}
                  href={item.href}
                  icon={item.icon}
                  label={item.label}
                  onClick={onClose}
                />
              ))
            )
          )}
        </nav>

        {/* Logout */}
        <div className="border-t border-border p-3">
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground pointer-coarse:min-h-11 md:justify-center lg:justify-start"
            >
              <LogOut className="h-5 w-5 shrink-0" strokeWidth={1.5} />
              <span className="hidden lg:inline">Cerrar Sesión</span>
            </button>
          </form>
        </div>
      </aside>
    </>
  )
}
