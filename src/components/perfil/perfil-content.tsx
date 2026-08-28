"use client"

import { useState } from "react"
import { KeyRound, LogOut, Pencil, Trash2 } from "lucide-react"

import { PageHeader } from "@/components/dashboard/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ProfileField } from "@/components/dashboard/profile-field"
import { PerfilDialog } from "./perfil-dialog"
import { PasswordDialog } from "./password-dialog"
import { ROLE_LABELS, ROLE_COLORS } from "@/types/database"
import type { PerfilData } from "@/lib/dal/profile"

interface PerfilContentProps {
  data: PerfilData | null
  loadError?: string | null
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
}

export function PerfilContent({ data, loadError }: PerfilContentProps) {
  const [showEdit, setShowEdit] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const hasNoContext =
    data &&
    !data.address.country &&
    !data.address.departamento &&
    !data.address.ciudad &&
    !data.address.sede &&
    !data.address.programa

  return (
    <>
      <PageHeader
        title="Mi Perfil"
        description="Información personal y preferencias de cuenta"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Mi Perfil" },
        ]}
      />

      {loadError || !data ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-sm text-muted-foreground">
              {loadError || "No se pudo cargar la información del perfil. Intenta de nuevo."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Información Personal */}
          <Card>
            <CardHeader className="flex flex-row items-start justify-between space-y-0">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft">
                  <span className="text-xl font-bold text-primary">
                    {getInitials(data.fullName)}
                  </span>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{data.fullName}</h3>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${ROLE_COLORS[data.role]}`}
                  >
                    {ROLE_LABELS[data.role]}
                  </span>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {data.address.sede ?? data.address.country ?? "Sin contexto activo"}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
                <Pencil className="mr-1.5 h-3.5 w-3.5" />
                Editar
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <ProfileField label="Nombre" value={data.fullName.split(" ")[0]} />
                <ProfileField label="Apellido" value={data.fullName.split(" ").slice(1).join(" ")} />
                <ProfileField label="Correo electrónico" value={data.email} />
                <ProfileField label="Teléfono" value={data.phone ?? "—"} />
                <ProfileField label="Biografía" value={data.bio ?? "—"} span={2} />
              </div>
            </CardContent>
          </Card>

          {/* Dirección (contexto activo) */}
          <Card>
            <CardHeader>
              <CardTitle>Dirección</CardTitle>
            </CardHeader>
            <CardContent>
              {hasNoContext ? (
                <p className="text-sm text-muted-foreground">
                  Selecciona un contexto activo desde el menú lateral para mostrar tu país, sede y
                  ciudad.
                </p>
              ) : (
                <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  <ProfileField label="País" value={data.address.country ?? "—"} />
                  <ProfileField label="Departamento" value={data.address.departamento ?? "—"} />
                  <ProfileField label="Ciudad / Municipio" value={data.address.ciudad ?? "—"} />
                  <ProfileField label="Sede" value={data.address.sede ?? "—"} />
                  <ProfileField label="Programa" value={data.address.programa ?? "—"} span={2} />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Seguridad */}
          <Card>
            <CardHeader>
              <CardTitle>Seguridad</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-foreground">Cambiar Contraseña</p>
                  <p className="text-xs text-muted-foreground">
                    Actualiza tu contraseña de acceso (se verifica la actual)
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setShowPassword(true)}>
                  <KeyRound className="mr-1.5 h-3.5 w-3.5" />
                  Cambiar
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Zona de Peligro */}
          <Card>
            <CardHeader>
              <CardTitle className="text-destructive">Zona de Peligro</CardTitle>
            </CardHeader>
            <CardContent className="space-y-0">
              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Cerrar sesión en todos los dispositivos
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Cierra todas las sesiones activas en otros dispositivos
                  </p>
                </div>
                <Button variant="outline" size="sm">
                  <LogOut className="mr-1.5 h-3.5 w-3.5" />
                  Cerrar Sesión
                </Button>
              </div>

              <div className="border-t border-border" />

              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-destructive">Eliminar cuenta</p>
                  <p className="text-xs text-muted-foreground">
                    Elimina permanentemente tu cuenta y todos los datos asociados
                  </p>
                </div>
                <Button variant="destructive" size="sm">
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  Eliminar Cuenta
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {showEdit && data && <PerfilDialog data={data} onClose={() => setShowEdit(false)} />}
      {showPassword && <PasswordDialog onClose={() => setShowPassword(false)} />}
    </>
  )
}