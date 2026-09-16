"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Trash2 } from "lucide-react"
import { eliminarGrupoAction } from "@/app/actions/grupos"
import { Button } from "@/components/ui/button"

interface EliminarGrupoButtonProps {
  grupoId: string
  nombre: string
}

export function EliminarGrupoButton({ grupoId, nombre }: EliminarGrupoButtonProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function eliminar() {
    if (
      !window.confirm(
        `¿Eliminar el grupo "${nombre}"? Esta acción es IRREVERSIBLE: se borrarán sus alumnos, asignaciones de tutor, reemplazos, sesiones y asistencias.`,
      )
    )
      return
    startTransition(async () => {
      const res = await eliminarGrupoAction({ grupoId })
      if (!res.ok) window.alert(res.error ?? "No se pudo eliminar el grupo.")
      else router.refresh()
    })
  }

  return (
    <Button
      size="sm"
      variant="ghost"
      className="text-destructive"
      disabled={isPending}
      onClick={eliminar}
      title="Eliminar definitivamente el grupo y todo su histórico"
    >
      {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
      Eliminar
    </Button>
  )
}