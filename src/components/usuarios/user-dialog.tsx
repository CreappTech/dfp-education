"use client"

import { useState, useTransition } from "react"
import { Eye, EyeOff, KeyRound, Mail, Plus, RefreshCw, UserPen, X } from "lucide-react"
import { editMembershipAction, createUserAction } from "@/app/actions/usuarios"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { ASSIGNABLE_ROLES, RoleScopeFields } from "./membership-shared"
import type { AdminUser } from "@/lib/dal/admin"
import type { Membership, UserRole } from "@/types/database"
import type { ScopeOption } from "@/app/usuarios/page"

interface Scopes {
  sedes: ScopeOption[]
  programas: ScopeOption[]
  countries: ScopeOption[]
}

interface UserDialogProps {
  mode: "create" | "edit"
  membership?: Membership
  user?: AdminUser
  scopes: Scopes
  onClose: () => void
}

function splitFullName(fullName: string) {
  const parts = fullName.trim().split(/\s+/)
  return {
    nombre: parts[0] ?? "",
    apellido: parts.slice(1).join(" "),
  }
}

export function UserDialog({ mode, membership, user, scopes, onClose }: UserDialogProps) {
  const isEdit = mode === "edit"
  const { nombre, apellido } = splitFullName(user?.fullName ?? "")

  const [role, setRole] = useState<UserRole>(membership?.role ?? "TUTOR_GRUPO")
  const [isActive, setIsActive] = useState<boolean>(membership?.is_active ?? true)
  const [showPassword, setShowPassword] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; error?: string }>({ ok: true })
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const fullName = `${fd.get("nombre")?.toString() ?? ""} ${fd.get("apellido")?.toString() ?? ""}`.trim()
    const password = fd.get("password")?.toString() ?? ""
    const payload = {
      role: (fd.get("role") as UserRole) ?? "TUTOR_GRUPO",
      sedeId: fd.get("sedeId")?.toString() || null,
      programaId: fd.get("programaId")?.toString() || null,
      countryId: fd.get("countryId")?.toString() || null,
    }

    startTransition(async () => {
      const res = isEdit
        ? await editMembershipAction({
            membershipId: membership!.id,
            userId: user!.id,
            fullName,
            password: password || null,
            ...payload,
            isActive,
          })
        : await createUserAction({
            email: `${fd.get("email-username")?.toString() ?? ""}@dfp.edu.co`,
            fullName,
            password,
            ...payload,
          })
      setResult(res)
      if (res.ok) onClose()
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl bg-card p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between">
          <div className="flex items-center gap-2">
            {isEdit ? (
              <UserPen className="h-4 w-4 text-primary" />
            ) : (
              <Plus className="h-4 w-4 text-primary" />
            )}
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                {isEdit ? "Editar usuario" : "Crear usuario"}
              </h3>
              <p className="text-xs text-muted-foreground">
                {isEdit
                  ? "Actualiza el nombre, rol, estado y alcance territorial del usuario."
                  : "Crea el usuario con su contraseña, rol y alcance."}
              </p>
            </div>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 pointer-coarse:h-11 pointer-coarse:w-11">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="user-nombre">Nombre</Label>
              <Input
                id="user-nombre"
                name="nombre"
                required
                minLength={2}
                maxLength={60}
                defaultValue={nombre}
                placeholder="Nombre"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="user-apellido">Apellido</Label>
              <Input
                id="user-apellido"
                name="apellido"
                required
                minLength={2}
                maxLength={60}
                defaultValue={apellido}
                placeholder="Apellido"
                className="mt-1"
              />
            </div>
          </div>

          {!isEdit && (
            <div>
              <Label htmlFor="user-email">Correo electrónico</Label>
              <div className="relative mt-1 flex items-center">
                <Mail className="absolute left-3 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="user-email"
                  name="email-username"
                  type="text"
                  required
                  minLength={1}
                  placeholder="usuario"
                  className="min-w-0 pl-9 rounded-r-none"
                />
                <span className="flex shrink-0 items-center px-3 h-9 border border-l-0 border-input bg-muted rounded-r-md text-sm text-muted-foreground whitespace-nowrap">
                  @dfp.edu.co
                </span>
              </div>
            </div>
          )}

          <RoleScopeFields
            role={role}
            onRoleChange={setRole}
            scopes={scopes}
            roles={ASSIGNABLE_ROLES}
            sedeId={membership?.sede_id ?? undefined}
            programaId={membership?.programa_id ?? undefined}
            countryId={membership?.country_id ?? undefined}
          />

          {role === "COORDINADOR_PROGRAMA" && !isEdit && (
            <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
              Si no asignas sede y programa ahora, el coordinador de programa quedará en estado <strong>pendiente de asignación</strong> y podrá completarse después.
            </p>
          )}

          <div>
            <Label htmlFor="user-password">
              {isEdit ? "Nueva contraseña (opcional)" : "Contraseña"}
            </Label>
            <div className="relative mt-1">
              <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="user-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required={!isEdit}
                minLength={8}
                autoComplete="new-password"
                placeholder={isEdit ? "Déjala en blanco para no cambiarla" : "Mínimo 8 caracteres"}
                className="pl-9 pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-0 top-1/2 h-8 w-8 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                tabIndex={-1}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {isEdit && (
            <div>
              <Label htmlFor="user-estado">Estado</Label>
              <Select
                id="user-estado"
                name="estado"
                value={isActive ? "activo" : "inactivo"}
                onChange={(e) => setIsActive(e.target.value === "activo")}
              >
                <option value="activo">Activo</option>
                <option value="inactivo">Inactivo</option>
              </Select>
            </div>
          )}

          {isEdit && (
            <div>
              <Label>Correo electrónico</Label>
              <p className="mt-1.5 text-sm text-muted-foreground">{user?.email ?? "Sin correo"}</p>
            </div>
          )}

          {result.error && !result.ok && (
            <p className="text-sm text-destructive">{result.error}</p>
          )}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={isPending} className="gap-2">
              {isPending ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : isEdit ? (
                <UserPen className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {isEdit ? "Guardar cambios" : "Crear usuario"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}