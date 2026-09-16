"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import type { GrupoDistribucionOption, MaterialRow } from "@/lib/dal"

export function DistribucionSelector({
  grupos,
  materiales,
}: {
  grupos: GrupoDistribucionOption[]
  materiales: MaterialRow[]
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [grupoId, setGrupoId] = useState(searchParams.get("grupo") ?? "")
  const [materialId, setMaterialId] = useState(searchParams.get("material") ?? "")

  function abrir() {
    router.push(`/dashboard/material/distribucion?grupo=${grupoId}&material=${materialId}`)
  }

  const sinGrupos = grupos.length === 0
  const sinMateriales = materiales.length === 0

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Selecciona grupo y material</CardTitle>
      </CardHeader>
      <CardContent>
        {sinGrupos && (
          <p className="mb-3 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            No tienes grupos activos asignados. Contacta a un coordinador para asignarte un grupo.
          </p>
        )}
        {sinMateriales && (
          <p className="mb-3 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            No hay materiales registrados para tus grupos todavía.
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            abrir()
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="dc-grupo">Grupo</Label>
            <Select
              id="dc-grupo"
              value={grupoId}
              onChange={(e) => setGrupoId(e.target.value)}
              disabled={sinGrupos}
              required
            >
              <option value="" disabled>
                Selecciona un grupo
              </option>
              {grupos.map((g) => (
                <option key={g.grupoId} value={g.grupoId}>
                  {g.nombre} · {g.sedeNombre}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dc-material">Material</Label>
            <Select
              id="dc-material"
              value={materialId}
              onChange={(e) => setMaterialId(e.target.value)}
              disabled={sinMateriales}
              required
            >
              <option value="" disabled>
                Selecciona un material
              </option>
              {materiales.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre} · {m.moduloNombre} ({m.programaNombre})
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={sinGrupos || sinMateriales || !grupoId || !materialId}>
              Abrir checklist
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}