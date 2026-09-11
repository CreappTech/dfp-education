"use client"

import { useState, useTransition } from "react"
import { KeyRound, RefreshCw, X } from "lucide-react"
import { changePasswordAction } from "@/app/actions/perfil"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface PasswordDialogProps {
  onClose: () => void
}

export function PasswordDialog({ onClose }: PasswordDialogProps) {
  const [result, setResult] = useState<{ ok: boolean; error?: string }>({ ok: true })
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const currentPassword = fd.get("currentPassword")?.toString() ?? ""
    const newPassword = fd.get("newPassword")?.toString() ?? ""
    const confirmPassword = fd.get("confirmPassword")?.toString() ?? ""

    if (newPassword !== confirmPassword) {
      setResult({ ok: false, error: "La confirmación no coincide con la nueva contraseña." })
      return
    }

    startTransition(async () => {
      const res = await changePasswordAction({ currentPassword, newPassword })
      setResult(res)
      if (res.ok) onClose()
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-xl bg-card p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Cambiar contraseña</h3>
              <p className="text-xs text-muted-foreground">
                Verificamos tu contraseña actual antes de cambiarla.
              </p>
            </div>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 pointer-coarse:h-11 pointer-coarse:w-11">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="pw-actual">Contraseña actual</Label>
            <Input
              id="pw-actual"
              name="currentPassword"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Tu contraseña actual"
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="pw-nueva">Nueva contraseña</Label>
            <Input
              id="pw-nueva"
              name="newPassword"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="pw-confirmar">Confirmar nueva contraseña</Label>
            <Input
              id="pw-confirmar"
              name="confirmPassword"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              placeholder="Repite la nueva contraseña"
              className="mt-1"
            />
          </div>

          {result.error && !result.ok && (
            <p className="text-sm text-destructive">{result.error}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={isPending} className="gap-2">
              {isPending && <RefreshCw className="h-4 w-4 animate-spin" />}
              Cambiar contraseña
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}