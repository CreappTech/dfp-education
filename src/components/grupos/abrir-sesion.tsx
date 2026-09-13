"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { abrirSesionDelDiaAction } from "@/app/actions/grupos"
import { Button } from "@/components/ui/button"
import { hoyColombia } from "@/lib/hoy"

export function AbrirSesion({ grupoId }: { grupoId: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function abrir() {
    setError(null)
    startTransition(async () => {
      const fecha = hoyColombia()
      const res = await abrirSesionDelDiaAction({ grupoId, fecha })
      if (!res.ok) setError(res.error ?? "No se pudo abrir la sesión.")
      else {
        router.replace(`/dashboard/mis-grupos/asistencia/${grupoId}?fecha=${fecha}`)
        router.refresh()
      }
    })
  }

  return (
    <div className="py-8">
      {error && (
        <p className="mb-4 rounded-lg border border-destructive-border bg-destructive-bg px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-col items-center gap-3 text-center">
        <p className="max-w-md text-sm text-muted-foreground">
          No existe una sesión abierta para este grupo en la fecha de hoy. Al abrirla se
          registra la sesión y podrás marcar la asistencia de los alumnos activos.
        </p>
        <Button onClick={abrir} disabled={isPending}>
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Abrir sesión del día
        </Button>
      </div>
    </div>
  )
}