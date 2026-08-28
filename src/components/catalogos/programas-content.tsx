"use client"

import { useState, useTransition } from "react"
import { BookOpen, Pencil, Plus, RefreshCw, Power, X } from "lucide-react"
import {
  createProgramaAction,
  updateProgramaAction,
  setProgramaActiveAction,
} from "@/app/actions/catalogos"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import type { Programa } from "@/types/database"

function Message({ text, ok }: { text?: string; ok: boolean }) {
  if (!text && ok) return null
  return <p className={ok ? "text-sm text-emerald-600" : "text-sm text-destructive"}>{text}</p>
}

function ProgramaForm({ initial, onDone }: { initial?: Programa | null; onDone: () => void }) {
  const [name, setName] = useState(initial?.name ?? "")
  const [description, setDescription] = useState(initial?.description ?? "")
  const [result, setResult] = useState<{ ok: boolean; error?: string }>({ ok: true })
  const [isPending, startTransition] = useTransition()

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    startTransition(async () => {
      const payload = { name, description: description || null }
      const res = initial
        ? await updateProgramaAction({ ...payload, id: initial.id })
        : await createProgramaAction(payload)
      setResult(res)
      if (res.ok) {
        setName("")
        setDescription("")
        onDone()
      }
    })
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="prog-name">Nombre del programa</Label>
          <Input
            id="prog-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Nueva Generación"
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="prog-desc">Descripción (opcional)</Label>
          <Input
            id="prog-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Enfoque y propósito del programa"
            className="mt-1"
          />
        </div>
      </div>

      <Message text={result.error} ok={result.ok} />

      <div className="flex flex-wrap items-center justify-end gap-2">
        {initial && (
          <Button type="button" variant="outline" onClick={onDone}>
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={isPending || !name.trim()} className="gap-2">
          {isPending ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {initial ? "Guardar cambios" : "Crear programa"}
        </Button>
      </div>
    </form>
  )
}

function ProgramaRow({
  programa,
  onEdit,
}: {
  programa: Programa
  onEdit: () => void
}) {
  const [result, setResult] = useState<{ ok: boolean; error?: string }>({ ok: true })
  const [isPending, startTransition] = useTransition()

  return (
    <Card
      className={
        "p-5 " +
        (programa.is_active ? "" : "opacity-60")
      }
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 mb-3">
        <BookOpen className="h-5 w-5 text-primary" />
      </div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">{programa.name}</h3>
            <span
              className={
                programa.is_active
                  ? "inline-flex items-center rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary"
                  : "inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
              }
            >
              {programa.is_active ? "Activo" : "Inactivo"}
            </span>
          </div>
          {programa.description && (
            <p className="mt-1 text-xs text-muted-foreground">{programa.description}</p>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={onEdit} className="gap-2">
          <Pencil className="h-3.5 w-3.5" />
          Editar
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              const res = await setProgramaActiveAction({
                id: programa.id,
                isActive: !programa.is_active,
              })
              setResult(res)
            })
          }
          className="gap-2"
        >
          {isPending ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Power className="h-3.5 w-3.5" />
          )}
          {programa.is_active ? "Desactivar" : "Activar"}
        </Button>
        <Message text={result.error} ok={result.ok} />
      </div>
    </Card>
  )
}

export function ProgramasContent({ programas }: { programas: Programa[] }) {
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const editing = editingId ? programas.find((p) => p.id === editingId) ?? null : null
  const showForm = showCreate || !!editing

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              {editing ? "Editar programa" : "Nuevo programa"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {editing
                ? "Modifica el programa y guarda los cambios."
                : "Crea un programa académico o de formación del DFP."}
            </p>
          </div>
          {showForm && (
            <Button variant="outline" size="sm" className="gap-2" onClick={() => { setShowCreate(false); setEditingId(null); }}>
              <X className="h-4 w-4" />
              Cancelar
            </Button>
          )}
        </div>

        {showForm ? (
          <ProgramaForm initial={editing} onDone={() => { setShowCreate(false); setEditingId(null); }} />
        ) : (
          <Button onClick={() => setShowCreate(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Crear programa
          </Button>
        )}
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {programas.length === 0 ? (
          <p className="text-sm text-muted-foreground sm:col-span-2 lg:col-span-3">
            No hay programas registrados.
          </p>
        ) : (
          programas.map((p) => (
            <ProgramaRow
              key={p.id}
              programa={p}
              onEdit={() => {
                setEditingId(p.id === editingId ? null : p.id)
                setShowCreate(false)
              }}
            />
          ))
        )}
      </div>
    </div>
  )
}