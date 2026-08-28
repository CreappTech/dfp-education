"use client"

import { useTransition } from "react"
import { selectContextAction } from "@/app/actions/usuarios"
import { Select } from "@/components/ui/select"
import type { Membership } from "@/types/database"
import { ROLE_LABELS } from "@/types/database"

interface ContextSwitcherProps {
  memberships: Membership[]
  activeMembershipId: string | null
  labels: Record<string, string>
}

export function ContextSwitcher({
  memberships,
  activeMembershipId,
  labels,
}: ContextSwitcherProps) {
  const [isPending, startTransition] = useTransition()

  const available = memberships.filter((m) => m.is_active)
  if (available.length < 1) return null

  const active = available.find((m) => m.id === activeMembershipId)

  const scopeName = (m: Membership) => {
    const id = m.sede_id ?? m.programa_id ?? m.country_id
    return id && labels[id] ? ` · ${labels[id]}` : ""
  }

  return (
    <div className="border-b border-border px-5 py-3">
      <label className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        Contexto activo
      </label>
      <Select
        value={active?.id ?? ""}
        disabled={isPending}
        onChange={(e) => {
          const id = e.target.value
          if (!id) return
          startTransition(async () => {
            await selectContextAction({ membershipId: id })
          })
        }}
        className="mt-1.5"
      >
        {available.length > 1 && (
          <option value={active?.id ?? ""} disabled>
            Seleccionar contexto…
          </option>
        )}
        {available.map((m) => (
          <option key={m.id} value={m.id}>
            {ROLE_LABELS[m.role]}
            {scopeName(m)}
          </option>
        ))}
      </Select>
      {isPending && (
        <p className="mt-1 text-[10px] text-muted-foreground">Cambiando contexto…</p>
      )}
    </div>
  )
}