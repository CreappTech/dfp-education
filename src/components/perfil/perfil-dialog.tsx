"use client"

import { useState, useTransition } from "react"
import { RefreshCw, UserPen, X } from "lucide-react"
import { updateProfileAction } from "@/app/actions/perfil"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { PerfilData } from "@/lib/dal/profile"

function splitFullName(fullName: string) {
  const parts = fullName.trim().split(/\s+/)
  return {
    nombre: parts[0] ?? "",
    apellido: parts.slice(1).join(" "),
  }
}

interface PerfilDialogProps {
  data: PerfilData
  onClose: () => void
}

export function PerfilDialog({ data, onClose }: PerfilDialogProps) {
  const { nombre, apellido } = splitFullName(data.fullName)

  const [result, setResult] = useState<{ ok: boolean; error?: string }>({ ok: true })
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)

    startTransition(async () => {
      const res = await updateProfileAction({
        nombre: fd.get("nombre")?.toString() ?? "",
        apellido: fd.get("apellido")?.toString() ?? "",
        phone: fd.get("phone")?.toString() || null,
        bio: fd.get("bio")?.toString() || null,
      })
      setResult(res)
      if (res.ok) onClose()
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-xl bg-card p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between">
          <div className="flex items-center gap-2">
            <UserPen className="h-4 w-4 text-primary" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Editar información personal</h3>
              <p className="text-xs text-muted-foreground">
                Actualiza tus datos personales. Solo afecta tu propio perfil.
              </p>
            </div>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 pointer-coarse:h-11 pointer-coarse:w-11">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="perfil-nombre">Nombre</Label>
              <Input
                id="perfil-nombre"
                name="nombre"
                required
                minLength={2}
                maxLength={60}
                defaultValue={nombre}
                placeholder="Nombre"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="perfil-apellido">Apellido</Label>
              <Input
                id="perfil-apellido"
                name="apellido"
                required
                minLength={2}
                maxLength={60}
                defaultValue={apellido}
                placeholder="Apellido"
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="perfil-phone">Teléfono</Label>
            <Input
              id="perfil-phone"
              name="phone"
              type="tel"
              maxLength={30}
              defaultValue={data.phone ?? ""}
              placeholder="+57 300 123 4567"
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="perfil-bio">Biografía</Label>
            <textarea
              id="perfil-bio"
              name="bio"
              rows={3}
              maxLength={500}
              defaultValue={data.bio ?? ""}
              placeholder="Cuéntanos un poco sobre ti"
              className="mt-1 flex w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-foreground shadow-sm transition-colors placeholder:text-placeholder focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <Label>Correo electrónico</Label>
            <p className="mt-1.5 text-sm text-muted-foreground">{data.email || "Sin correo"}</p>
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
              Guardar cambios
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}