"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { solicitarMaterialAction } from "@/app/actions/material"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"

interface SolicitarMaterialDialogProps {
  materialId: string
  materialNombre: string
  sedes: { id: string; name: string }[]
  open: boolean
  onClose: () => void
}

function SolicitarMaterialDialog({ materialId, materialNombre, sedes, open, onClose }: SolicitarMaterialDialogProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [sedeId, setSedeId] = useState("")
  const [cantidad, setCantidad] = useState("")
  const [notas, setNotas] = useState("")

  if (!open) return null

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const res = await solicitarMaterialAction({ materialId, sedeId, cantidadSolicitada: cantidad, notas })
      if (!res.ok) {
        setError(res.error ?? "No se pudo solicitar el material.")
        return
      }
      setSedeId("")
      setCantidad("")
      setNotas("")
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
        <h3 className="mb-1 text-base font-semibold text-foreground">Solicitar material</h3>
        <p className="mb-4 text-sm text-muted-foreground">{materialNombre}</p>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="sl-sede">Sede</Label>
            <Select id="sl-sede" value={sedeId} onChange={(e) => setSedeId(e.target.value)} required>
              <option value="" disabled>
                Selecciona una sede
              </option>
              {sedes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sl-cantidad">Cantidad solicitada</Label>
            <Input
              id="sl-cantidad"
              type="number"
              inputMode="numeric"
              min={1}
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              placeholder="Ej. 25"
              required
            />
            {cantidad === "" && (
              <p className="text-xs text-muted-foreground">
                La solicitud se registra como pendiente hasta que se reciba el material.
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sl-notas">Notas (opcional)</Label>
            <Input
              id="sl-notas"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Observaciones del pedido"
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
              Solicitar
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function SolicitarMaterialButton({
  materialId,
  materialNombre,
  sedes,
}: {
  materialId: string
  materialNombre: string
  sedes: { id: string; name: string }[]
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Solicitar
      </Button>
      <SolicitarMaterialDialog
        materialId={materialId}
        materialNombre={materialNombre}
        sedes={sedes}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  )
}