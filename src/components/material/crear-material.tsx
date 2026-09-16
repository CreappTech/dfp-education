"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { crearMaterialAction } from "@/app/actions/material"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { MATERIAL_UNIDAD_OPTIONS } from "@/types/database"

interface ModuloOption {
  id: string
  nombre: string
  programaNombre: string
}

interface CrearMaterialDialogProps {
  modulos: ModuloOption[]
  moduloPreselectado?: string
  open: boolean
  onClose: () => void
}

function CrearMaterialDialog({ modulos, moduloPreselectado, open, onClose }: CrearMaterialDialogProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [moduloId, setModuloId] = useState(moduloPreselectado ?? "")
  const [nombre, setNombre] = useState("")
  const [descripcion, setDescripcion] = useState("")
  const [unidad, setUnidad] = useState("pieza")

  if (!open) return null

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const res = await crearMaterialAction({ moduloId, nombre, descripcion, unidad })
      if (!res.ok) {
        setError(res.error ?? "No se pudo crear el material.")
        return
      }
      setModuloId("")
      setNombre("")
      setDescripcion("")
      setUnidad("pieza")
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
        <h3 className="mb-4 text-base font-semibold text-foreground">Nuevo material</h3>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="mt-modulo">Módulo</Label>
            <Select
              id="mt-modulo"
              value={moduloId}
              onChange={(e) => setModuloId(e.target.value)}
              required
            >
              <option value="" disabled>
                Selecciona un módulo
              </option>
              {modulos.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre} · {m.programaNombre}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mt-nombre">Nombre del material</Label>
            <Input
              id="mt-nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Cartilla de actividades"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mt-unidad">Unidad de medida</Label>
            <Select id="mt-unidad" value={unidad} onChange={(e) => setUnidad(e.target.value)}>
              {MATERIAL_UNIDAD_OPTIONS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mt-descripcion">Descripción (opcional)</Label>
            <Input
              id="mt-descripcion"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Detalles del material"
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
              Crear material
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function MaterialFormCard({
  modulos,
  moduloPreselectado,
}: {
  modulos: ModuloOption[]
  moduloPreselectado?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>+ Nuevo material</Button>
      <CrearMaterialDialog
        modulos={modulos}
        moduloPreselectado={moduloPreselectado}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  )
}