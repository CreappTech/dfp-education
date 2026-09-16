"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { crearModuloAction } from "@/app/actions/material"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"

interface CrearModuloDialogProps {
  programas: { id: string; name: string }[]
  open: boolean
  onClose: () => void
}

function CrearModuloDialog({ programas, open, onClose }: CrearModuloDialogProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [programaId, setProgramaId] = useState("")
  const [nombre, setNombre] = useState("")
  const [descripcion, setDescripcion] = useState("")
  const [orden, setOrden] = useState("")

  if (!open) return null

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const res = await crearModuloAction({ programaId, nombre, descripcion, orden })
      if (!res.ok) {
        setError(res.error ?? "No se pudo crear el módulo.")
        return
      }
      setProgramaId("")
      setNombre("")
      setDescripcion("")
      setOrden("")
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
        <h3 className="mb-4 text-base font-semibold text-foreground">Nuevo módulo</h3>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="md-programa">Programa</Label>
            <Select
              id="md-programa"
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
            <Label htmlFor="md-nombre">Nombre del módulo</Label>
            <Input
              id="md-nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Módulo 1 — Fundamentos"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="md-orden">Orden</Label>
            <Input
              id="md-orden"
              type="number"
              inputMode="numeric"
              min={1}
              max={99}
              value={orden}
              onChange={(e) => setOrden(e.target.value)}
              placeholder="Ej. 1 — vacío = primer orden"
            />
            <p className="text-xs text-muted-foreground">
              Define la secuencia de avance de los estudiantes. En blanco equivale a 1.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="md-descripcion">Descripción (opcional)</Label>
            <Input
              id="md-descripcion"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="¿Qué abarca este módulo?"
            />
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
              Crear módulo
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function ModuloFormCard({
  programas,
}: {
  programas: { id: string; name: string }[]
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>+ Nuevo módulo</Button>
      <CrearModuloDialog programas={programas} open={open} onClose={() => setOpen(false)} />
    </>
  )
}