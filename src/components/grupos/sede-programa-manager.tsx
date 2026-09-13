"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Plus, X } from "lucide-react"
import { agregarSedeProgramaAction, quitarSedeProgramaAction } from "@/app/actions/grupos"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"

interface SedeProgramaManagerProps {
  sedes: { id: string; name: string }[]
  programas: { id: string; name: string }[]
  pares: { sedeId: string; programaId: string }[]
}

export function SedeProgramaManager({ sedes, programas, pares }: SedeProgramaManagerProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [sedeId, setSedeId] = useState("")
  const [programaId, setProgramaId] = useState("")

  const setKey = (s: string, p: string) => `${s}|${p}`

  function agregar(e: React.FormEvent) {
    e.preventDefault()
    if (!sedeId || !programaId) return
    setError(null)
    startTransition(async () => {
      const res = await agregarSedeProgramaAction({ sedeId, programaId })
      if (!res.ok) setError(res.error ?? "No se pudo asociar.")
      else {
        setSedeId("")
        setProgramaId("")
        router.refresh()
      }
    })
  }

  function quitar(sedeIdQ: string, programaIdQ: string) {
    setError(null)
    startTransition(async () => {
      const res = await quitarSedeProgramaAction({ sedeId: sedeIdQ, programaId: programaIdQ })
      if (!res.ok) setError(res.error ?? "No se pudo desasociar.")
      else router.refresh()
    })
  }

  const nombresSede = Object.fromEntries(sedes.map((s) => [s.id, s.name]))
  const nombresPrograma = Object.fromEntries(programas.map((p) => [p.id, p.name]))

  return (
    <div className="space-y-5">
      {error && (
        <p className="rounded-lg border border-destructive-border bg-destructive-bg px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <form onSubmit={agregar} className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1 space-y-1.5">
          <Label htmlFor="sp-sede">Sede</Label>
          <Select id="sp-sede" value={sedeId} onChange={(e) => setSedeId(e.target.value)}>
            <option value="">Selecciona una sede</option>
            {sedes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="min-w-48 flex-1 space-y-1.5">
          <Label htmlFor="sp-prog">Programa</Label>
          <Select id="sp-prog" value={programaId} onChange={(e) => setProgramaId(e.target.value)}>
            <option value="">Selecciona un programa</option>
            {programas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>
        <Button type="submit" disabled={!sedeId || !programaId || isPending}>
          {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
          Asociar
        </Button>
      </form>

      {pares.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">
          Aún no hay asociaciones sede ↔ programa.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {[...pares]
            .sort((a, b) =>
              (nombresSede[a.sedeId] ?? "").localeCompare(nombresSede[b.sedeId] ?? ""),
            )
            .map((p) => (
              <li key={setKey(p.sedeId, p.programaId)} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1 text-sm">
                  <span className="font-medium text-foreground">
                    {nombresSede[p.sedeId] ?? p.sedeId}
                  </span>
                  <span className="mx-1.5 text-muted-foreground">→</span>
                  <span>{nombresPrograma[p.programaId] ?? p.programaId}</span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  disabled={isPending}
                  onClick={() => quitar(p.sedeId, p.programaId)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </li>
            ))}
        </ul>
      )}
    </div>
  )
}