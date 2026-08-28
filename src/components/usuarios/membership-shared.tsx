"use client"

import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import type { UserRole } from "@/types/database"
import { ROLE_LABELS } from "@/types/database"
import type { ScopeOption } from "@/app/usuarios/page"

export const ROLES: UserRole[] = [
  "COORDINADOR_GENERAL",
  "COORDINADOR_PAIS",
  "COORDINADOR_PROGRAMA",
  "COORDINADOR_SEDE",
  "OFICIAL_DATOS",
  "PSICOSOCIAL",
  "TUTOR_GRUPO",
]

export const ASSIGNABLE_ROLES: UserRole[] = ROLES.filter(
  (r) => r !== "COORDINADOR_GENERAL",
)

export type ScopeKind = "none" | "country" | "sede" | "programa-sede" | "tutor"

export function scopeKindFor(role: UserRole): ScopeKind {
  switch (role) {
    case "COORDINADOR_GENERAL":
    case "OFICIAL_DATOS":
      return "none"
    case "COORDINADOR_PAIS":
      return "country"
    case "COORDINADOR_SEDE":
      return "sede"
    case "COORDINADOR_PROGRAMA":
    case "PSICOSOCIAL":
      return "programa-sede"
    case "TUTOR_GRUPO":
      return "tutor"
  }
}

interface RoleScopeFieldsProps {
  role: UserRole
  onRoleChange: (role: UserRole) => void
  scopes: { sedes: ScopeOption[]; programas: ScopeOption[]; countries: ScopeOption[] }
  sedeId?: string
  programaId?: string
  countryId?: string
  roles?: UserRole[]
}

export function RoleScopeFields({
  role,
  onRoleChange,
  scopes,
  sedeId,
  programaId,
  countryId,
  roles = ROLES,
}: RoleScopeFieldsProps) {
  const kind = scopeKindFor(role)

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <Label htmlFor="role">Rol</Label>
        <Select
          id="role"
          name="role"
          value={role}
          onChange={(e) => onRoleChange(e.target.value as UserRole)}
        >
          {roles.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </Select>
      </div>

      {kind === "country" && (
        <div>
          <Label htmlFor="countryId">País</Label>
          <Select id="countryId" name="countryId" defaultValue={countryId ?? ""}>
            <option value="" disabled>
              Seleccionar país
            </option>
            {scopes.countries.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
      )}

      {kind === "sede" && (
        <div>
          <Label htmlFor="sedeId">Sede</Label>
          <Select id="sedeId" name="sedeId" defaultValue={sedeId ?? ""}>
            <option value="" disabled>
              Seleccionar sede
            </option>
            {scopes.sedes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>
      )}

      {kind === "programa-sede" && (
        <>
          <div>
            <Label htmlFor="programaId">Programa</Label>
            <Select id="programaId" name="programaId" defaultValue={programaId ?? ""}>
              <option value="" disabled>
                Seleccionar programa
              </option>
              {scopes.programas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="sedeId">Sede</Label>
            <Select id="sedeId" name="sedeId" defaultValue={sedeId ?? ""}>
              <option value="" disabled>
                Seleccionar sede
              </option>
              {scopes.sedes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
        </>
      )}

      {kind === "tutor" && (
        <div>
          <Label htmlFor="programaId">Programa (opcional)</Label>
          <Select id="programaId" name="programaId" defaultValue={programaId ?? ""}>
            <option value="">Sin programa asignado</option>
            {scopes.programas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>
      )}
    </div>
  )
}