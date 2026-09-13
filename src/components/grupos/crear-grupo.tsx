"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { crearGrupoAction } from "@/app/actions/grupos"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"

interface CrearGrupoDialogProps {
  sedes: { id: string; name: string }[]
  programas: { id: string; name: string }[]
  open: boolean
  onClose: () => void
}

export function CrearGrupoDialog({ sedes, programas, open, onClose }: CrearGrupoDialogProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [sedeId, setSedeId] = useState("")
  const [programaId, setProgramaId] = useState("")
  const [nombre, setNombre] = useState("")
  const [cupo, setCupo] = useState("")

  if (!open) return null

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const res = await crearGrupoAction({
        programaId,
        sedeId,
        nombre,
        cupo: cupo === "" ? undefined : Number(cupo),
      })
      if (!res.ok) {
        setError(res.error ?? "No se pudo crear el grupo.")
        return
      }
      setSedeId("")
      setProgramaId("")
      setNombre("")
      setCupo("")
      onClose()
      router.refresh()
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-4 text-base font-semibold text-foreground">Nuevo grupo</h3>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="sp-programa">Programa</Label>
            <Select
              id="sp-programa"
              value={programaId}
              onChange={(e) => setProgramaId(e.target.value)}
              required
            >
              <option value="" disabled>
                Selecciona un programa
              </option>
              {programas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sp-sede">Sede</Label>
            <Select
              id="sp-sede"
              value={sedeId}
              onChange={(e) => setSedeId(e.target.value)}
              required
            >
              <option value="" disabled>
                Selecciona una sede
              </option>
              {sedes
                .filter((s) => s.id)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sp-nombre">Nombre del grupo</Label>
            <Input
              id="sp-nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Grupo A — Mañana"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sp-cupo">
              Cupo de alumnos <span className="text-xs font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Input
              id="sp-cupo"
              type="number"
              inputMode="numeric"
              min={1}
              max={60}
              value={cupo}
              onChange={(e) => setCupo(e.target.value)}
              placeholder="Ej. 20 — vacío = sin límite"
            />
            <p className="text-xs text-muted-foreground">
              Límite de alumnos activos. Déjalo vacío para no limitar la capacidad.
            </p>
          </div>
          {error && (
            <p className="rounded-lg border border-destructive-border bg-destructive-bg px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Crear grupo
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function GrupoFormCard({ sedes, programas }: { sedes: { id: string; name: string }[]; programas: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>+ Nuevo grupo</Button>
      <CrearGrupoDialog
        sedes={sedes}
        programas={programas}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  )
}