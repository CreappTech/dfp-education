"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { recibirMaterialAction } from "@/app/actions/material"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface RecibirMaterialProps {
  inventarioId: string
  materialNombre: string
  sedeNombre: string
  solicitado: number
  recibido: number | null
}

export function RecibirMaterialDialog({ inventarioId, materialNombre, sedeNombre, solicitado, recibido }: RecibirMaterialProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [cantidad, setCantidad] = useState(recibido !== null ? String(recibido) : "")
  const [notas, setNotas] = useState("")

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const res = await recibirMaterialAction({ inventarioSedeId: inventarioId, cantidadRecibida: cantidad, notas })
      if (!res.ok) {
        setError(res.error ?? "No se pudo registrar la recepción.")
        return
      }
      setNotas("")
      setOpen(false)
      router.refresh()
    })
  }

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        {recibido === null ? "Recibir" : "Editar recepción"}
      </Button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-1 text-base font-semibold text-foreground">Registrar recepción</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              {materialNombre} · {sedeNombre}
            </p>
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="rc-cantidad">
                  Cantidad recibida <span className="text-xs font-normal text-muted-foreground">(solicitado: {solicitado})</span>
                </Label>
                <Input
                  id="rc-cantidad"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  placeholder={String(solicitado)}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Si es menor a lo solicitado el estado quedará como recepción parcial.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rc-notas">Notas (opcional)</Label>
                <Input
                  id="rc-notas"
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  placeholder="Observaciones de la entrega"
                />
              </div>
              {error && (
                <p className="rounded-lg border border-destructive-border bg-destructive-bg px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Guardar recepción
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}