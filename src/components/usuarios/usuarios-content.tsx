"use client"

import { useMemo, useState, useTransition } from "react"
import { ChevronLeft, ChevronRight, FilterX, Pencil, Plus, Power, RefreshCw, Search, ShieldAlert, TriangleAlert } from "lucide-react"
import { editMembershipAction, revokeMembershipAction } from "@/app/actions/usuarios"
import { PageHeader } from "@/components/dashboard/page-header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { UserDialog } from "./user-dialog"
import { ROLE_COLORS, ROLE_LABELS } from "@/types/database"
import type { AdminUser } from "@/lib/dal/admin"
import type { Membership, UserRole } from "@/types/database"
import type { ScopeOption } from "@/app/usuarios/page"

export interface Scopes {
  sedes: ScopeOption[]
  programas: ScopeOption[]
  countries: ScopeOption[]
}

interface UsuariosContentProps {
  users: AdminUser[]
  membershipsByUser: Record<string, Membership[]>
  scopeOptions: Scopes
  loadError: string | null
  currentUserId: string
}

interface DialogState {
  mode: "create" | "edit"
  membership: Membership | null
  user: AdminUser | null
}

const PAGE_SIZE = 10

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

function scopeName(list: ScopeOption[], id: string | null) {
  if (!id) return null
  return list.find((x) => x.id === id)?.name ?? null
}

function ToolbarSelect({
  label,
  value,
  onChange,
  placeholder,
  children,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{placeholder}</option>
        {children}
      </Select>
    </div>
  )
}

function EstadoChip({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary">
      Activo
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
      Inactivo
    </span>
  )
}

function AsignacionChip({ estado }: { estado: 'pendiente' | 'asignado' }) {
  return estado === 'pendiente' ? (
    <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
      Pendiente
    </span>
  ) : null
}

interface RowData {
  u: AdminUser
  m: Membership | null
  sedeName: string | null
  programaName: string | null
}

function resolveRow(
  u: AdminUser,
  membershipsByUser: Record<string, Membership[]>,
  scopeOptions: Scopes,
): RowData {
  const m = (membershipsByUser[u.id] ?? []).find((x) => x.is_active) ?? null

  const sedeName = m
    ? scopeName(scopeOptions.sedes, m.sede_id) ??
      (m.country_id
        ? `País: ${scopeName(scopeOptions.countries, m.country_id) ?? "—"}`
        : null)
    : null
  const programaName = m ? scopeName(scopeOptions.programas, m.programa_id) : null

  return { u, m, sedeName, programaName }
}

function RowActions({
  membership,
  isSelf,
  onEdit,
}: {
  membership: Membership
  isSelf: boolean
  onEdit: () => void
}) {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  if (isSelf) return null

  function toggle() {
    setError(null)
    startTransition(async () => {
      const res = membership.is_active
        ? await revokeMembershipAction({ membershipId: membership.id })
        : await editMembershipAction({
            membershipId: membership.id,
            role: membership.role,
            sedeId: membership.sede_id,
            programaId: membership.programa_id,
            countryId: membership.country_id,
            isActive: true,
          })
      if (!res.ok) setError(res.error ?? "No se pudo actualizar el usuario.")
    })
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center justify-end gap-2">
        {membership.role !== "COORDINADOR_GENERAL" && membership.role !== "SUPER_ADMIN" && (
          <Button variant="outline" size="sm" onClick={onEdit} className="gap-1.5">
            <Pencil className="h-3.5 w-3.5" />
            Editar
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={toggle}
          className="gap-1.5"
        >
          {isPending ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Power className="h-3.5 w-3.5" />
          )}
          {membership.is_active ? "Desactivar" : "Reactivar"}
        </Button>
      </div>
      {error && <span className="max-w-[180px] text-right text-xs text-destructive">{error}</span>}
    </div>
  )
}

function MobileUserCard({
  row,
  isSelf,
  onEdit,
}: {
  row: RowData
  isSelf: boolean
  onEdit: () => void
}) {
  const { u, m, sedeName, programaName } = row

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <span className="text-xs font-semibold text-primary">
              {initials(u.fullName)}
            </span>
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">{u.fullName}</p>
            <p className="truncate text-sm text-muted-foreground">
              {u.email ?? "Sin correo"}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
              m ? ROLE_COLORS[m.role] : "bg-muted text-muted-foreground"
            }`}
          >
            {m ? ROLE_LABELS[m.role] : "Sin rol"}
          </span>
          {m && (
            <div className="flex gap-1">
              <EstadoChip active={m.is_active} />
              <AsignacionChip estado={m.estado_asignacion} />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
        <div>
          <p className="text-xs text-muted-foreground">Sede</p>
          <p className="truncate text-foreground">{sedeName ?? "—"}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Programa</p>
          <p className="truncate text-foreground">{programaName ?? "—"}</p>
        </div>
      </div>

      {m && (
        <div className="flex justify-end">
          <RowActions
            membership={m}
            isSelf={isSelf}
            onEdit={onEdit}
          />
        </div>
      )}
    </div>
  )
}

export function UsuariosContent({
  users,
  membershipsByUser,
  scopeOptions,
  loadError,
  currentUserId,
}: UsuariosContentProps) {
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [role, setRole] = useState("")
  const [sedeId, setSedeId] = useState("")
  const [programaId, setProgramaId] = useState("")
  const [countryId, setCountryId] = useState("")
  const [estado, setEstado] = useState("")
  const [asignacion, setAsignacion] = useState("")

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase()
    return users.filter((u) => {
      const m = (membershipsByUser[u.id] ?? []).find((x) => x.is_active) ?? null

      if (
        term &&
        !u.fullName.toLowerCase().includes(term) &&
        !(u.email ?? "").toLowerCase().includes(term)
      ) {
        return false
      }
      if (role === "SIN_ROL") {
        if (m) return false
      } else if (role && m?.role !== role) {
        return false
      }
      if (sedeId && m?.sede_id !== sedeId) return false
      if (programaId && m?.programa_id !== programaId) return false
      if (countryId && m?.country_id !== countryId) return false
      if (estado === "activo" && !m?.is_active) return false
      if (estado === "inactivo" && (!m || m.is_active)) return false
      if (asignacion && m?.estado_asignacion !== asignacion) return false
      return true
    })
  }, [users, membershipsByUser, search, role, sedeId, programaId, countryId, estado, asignacion])

  const hasFilters =
    search.trim() !== "" ||
    role !== "" ||
    sedeId !== "" ||
    programaId !== "" ||
    countryId !== "" ||
    estado !== "" ||
    asignacion !== ""

  function clearFilters() {
    setSearch("")
    setRole("")
    setSedeId("")
    setProgramaId("")
    setCountryId("")
    setEstado("")
    setAsignacion("")
    setPage(1)
  }

  function setFilter(setter: (value: string) => void) {
    return (value: string) => {
      setter(value)
      setPage(1)
    }
  }

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pagedUsers = filteredUsers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Usuarios"
        description="Gestiona usuarios, roles (membresías) y alcance territorial"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Usuarios" },
        ]}
        action={
          <Button
            onClick={() => setDialog({ mode: "create", membership: null, user: null })}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            Crear usuario
          </Button>
        }
      />

      {loadError && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{loadError}</p>
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="border-b border-border p-5">
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-placeholder" />
              <Input
                value={search}
                onChange={(e) => setFilter(setSearch)(e.target.value)}
                placeholder="Buscar por nombre o correo..."
                className="pl-10"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <ToolbarSelect label="Rol" value={role} onChange={setFilter(setRole)} placeholder="Todos los roles">
                <option value="SIN_ROL">Sin rol</option>
                {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </ToolbarSelect>
              <ToolbarSelect label="Sede" value={sedeId} onChange={setFilter(setSedeId)} placeholder="Todas las sedes">
                {scopeOptions.sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </ToolbarSelect>
              <ToolbarSelect label="Programa" value={programaId} onChange={setFilter(setProgramaId)} placeholder="Todos los programas">
                {scopeOptions.programas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </ToolbarSelect>
              <ToolbarSelect label="País" value={countryId} onChange={setFilter(setCountryId)} placeholder="Todos los países">
                {scopeOptions.countries.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </ToolbarSelect>
              <ToolbarSelect label="Estado" value={estado} onChange={setFilter(setEstado)} placeholder="Activos e inactivos">
                <option value="activo">Activo</option>
                <option value="inactivo">Inactivo</option>
              </ToolbarSelect>
              <ToolbarSelect label="Asignación" value={asignacion} onChange={setFilter(setAsignacion)} placeholder="Asignada y pendiente">
                <option value="asignado">Asignado</option>
                <option value="pendiente">Pendiente</option>
              </ToolbarSelect>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                {filteredUsers.length} {filteredUsers.length === 1 ? "usuario" : "usuarios"}
              </p>
              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1.5">
                  <FilterX className="h-3.5 w-3.5" />
                  Limpiar filtros
                </Button>
              )}
            </div>
          </div>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-10 text-center">
            <ShieldAlert className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {hasFilters
                ? "No hay usuarios que coincidan con los filtros seleccionados."
                : "No hay usuarios para mostrar."}
            </p>
          </div>
        ) : (
          <>
            <div className="md:hidden">
              <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
                {pagedUsers.map((u) => {
                  const row = resolveRow(u, membershipsByUser, scopeOptions)
                  return (
                    <MobileUserCard
                      key={u.id}
                      row={row}
                      isSelf={u.id === currentUserId}
                      onEdit={() =>
                        setDialog({ mode: "edit", membership: row.m!, user: u })
                      }
                    />
                  )
                })}
              </div>
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <th className="px-5 py-3">Nombre</th>
                    <th className="hidden px-5 py-3 lg:table-cell">Correo</th>
                    <th className="px-5 py-3">Rol</th>
                    <th className="px-5 py-3">Sede</th>
                    <th className="hidden px-5 py-3 lg:table-cell">Programa</th>
                    <th className="px-5 py-3">Estado</th>
                    <th className="sticky right-0 bg-card px-5 py-3 text-right shadow-[inset_10px_0_10px_-10px_rgba(15,23,42,0.15)]">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedUsers.map((u) => {
                    const { m, sedeName, programaName } = resolveRow(
                      u,
                      membershipsByUser,
                      scopeOptions,
                    )
                    return (
                      <tr
                        key={u.id}
                        className="border-b border-border last:border-0 hover:bg-background"
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                              <span className="text-xs font-semibold text-primary">
                                {initials(u.fullName)}
                              </span>
                            </div>
                            <p className="truncate font-semibold text-foreground">
                              {u.fullName}
                            </p>
                          </div>
                        </td>
                        <td className="hidden max-w-[220px] truncate px-5 py-3 text-muted-foreground lg:table-cell">
                          {u.email ?? "Sin correo"}
                        </td>
                        <td className="px-5 py-3">
                          {m ? (
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${ROLE_COLORS[m.role]}`}
                            >
                              {ROLE_LABELS[m.role]}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">Sin rol</span>
                          )}
                        </td>
                        <td className="max-w-[160px] truncate px-5 py-3 text-muted-foreground">
                          {sedeName ?? "—"}
                        </td>
                        <td className="hidden max-w-[160px] truncate px-5 py-3 text-muted-foreground lg:table-cell">
                          {programaName ?? "—"}
                        </td>
                        <td className="px-5 py-3">
                          {m ? (
                            <div className="flex flex-col gap-1">
                              <EstadoChip active={m.is_active} />
                              <AsignacionChip estado={m.estado_asignacion} />
                            </div>
                          ) : null}
                        </td>
                        <td className="sticky right-0 bg-card px-5 py-3 shadow-[inset_10px_0_10px_-10px_rgba(15,23,42,0.15)]">
                          {m && (
                            <RowActions
                              membership={m}
                              isSelf={u.id === currentUserId}
                              onEdit={() =>
                                setDialog({ mode: "edit", membership: m, user: u })
                              }
                            />
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {filteredUsers.length > PAGE_SIZE && (
              <div className="flex items-center justify-between border-t border-border px-5 py-3">
                <p className="text-xs text-muted-foreground">
                  Página {safePage} de {totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="gap-1"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="gap-1"
                  >
                    Siguiente
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {dialog && (
        <UserDialog
          mode={dialog.mode}
          membership={dialog.membership ?? undefined}
          user={dialog.user ?? undefined}
          scopes={scopeOptions}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  )
}