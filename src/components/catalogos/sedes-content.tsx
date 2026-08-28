"use client"

import { useState, useTransition } from "react"
import {
  Building2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Power,
  X,
} from "lucide-react"
import {
  createSedeAction,
  updateSedeAction,
  setSedeActiveAction,
} from "@/app/actions/catalogos"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Card } from "@/components/ui/card"
import type { SedeCatalogo, SedeFormOptions } from "@/lib/dal/catalogos"

function Message({ text, ok }: { text?: string; ok: boolean }) {
  if (!text && ok) return null
  return <p className={ok ? "text-sm text-emerald-600" : "text-sm text-destructive"}>{text}</p>
}

interface SedeFormProps {
  options: SedeFormOptions
  initial?: SedeCatalogo | null
  onDone: () => void
}

function SedeForm({ options, initial, onDone }: SedeFormProps) {
  const [countryId, setCountryId] = useState(
    initial ? options.departamentos.find((d) => d.id === options.municipios.find((m) => m.id === initial.municipio_id)?.departamento_id)?.country_id ?? "" : "",
  )
  const [departamentoId, setDepartamentoId] = useState(
    initial
      ? options.municipios.find((m) => m.id === initial.municipio_id)?.departamento_id ?? ""
      : "",
  )
  const [municipioId, setMunicipioId] = useState(initial?.municipio_id ?? "")
  const [barrioId, setBarrioId] = useState(initial?.barrio_id ?? "")
  const [name, setName] = useState(initial?.name ?? "")
  const [address, setAddress] = useState(initial?.address ?? "")
  const [result, setResult] = useState<{ ok: boolean; error?: string }>({ ok: true })
  const [isPending, startTransition] = useTransition()

  const departamentos = options.departamentos.filter((d) => d.country_id === countryId)
  const municipios = options.municipios.filter((m) => m.departamento_id === departamentoId)
  const barrios = options.barrios.filter((b) => b.municipio_id === municipioId)

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    startTransition(async () => {
      const payload = {
        name,
        municipioId,
        barrioId: barrioId || null,
        address: address || null,
      }
      const res = initial
        ? await updateSedeAction({ ...payload, id: initial.id, isActive: initial.is_active })
        : await createSedeAction(payload)
      setResult(res)
      if (res.ok) {
        setName("")
        setAddress("")
        setBarrioId("")
        onDone()
      }
    })
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <Label htmlFor="sede-name">Nombre de la sede</Label>
          <Input
            id="sede-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Iglesia Central"
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="sede-pais">País</Label>
          <Select
            id="sede-pais"
            className="mt-1"
            value={countryId}
            onChange={(e) => {
              setCountryId(e.target.value)
              setDepartamentoId("")
              setMunicipioId("")
              setBarrioId("")
            }}
          >
            <option value="" disabled>
              Seleccionar país
            </option>
            {options.paises.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="sede-departamento">Departamento</Label>
          <Select
            id="sede-departamento"
            className="mt-1"
            value={departamentoId}
            disabled={!countryId}
            onChange={(e) => {
              setDepartamentoId(e.target.value)
              setMunicipioId("")
              setBarrioId("")
            }}
          >
            <option value="" disabled>
              Seleccionar departamento
            </option>
            {departamentos.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="sede-municipio">Ciudad / Municipio</Label>
          <Select
            id="sede-municipio"
            className="mt-1"
            value={municipioId}
            disabled={!departamentoId}
            onChange={(e) => {
              setMunicipioId(e.target.value)
              setBarrioId("")
            }}
          >
            <option value="" disabled>
              Seleccionar ciudad / municipio
            </option>
            {municipios.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="sede-barrio">Barrio (opcional)</Label>
          <Select
            id="sede-barrio"
            className="mt-1"
            value={barrioId}
            disabled={!municipioId}
            onChange={(e) => setBarrioId(e.target.value)}
          >
            <option value="">Sin barrio</option>
            {barrios.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="sede-address">Dirección (opcional)</Label>
          <Input
            id="sede-address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Cra. 10 # 5-20"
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
        <Button type="submit" disabled={isPending || !name || !municipioId} className="gap-2">
          {isPending ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {initial ? "Guardar cambios" : "Crear sede"}
        </Button>
      </div>
    </form>
  )
}

function SedeRow({
  sede,
  onEdit,
}: {
  sede: SedeCatalogo
  onEdit: () => void
}) {
  const [result, setResult] = useState<{ ok: boolean; error?: string }>({ ok: true })
  const [isPending, startTransition] = useTransition()

  const ubicacion = [sede.pais, sede.departamento, sede.municipio, sede.barrio]
    .filter(Boolean)
    .join(" · ")

  return (
    <div
      className={
        "flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 " +
        (sede.is_active ? "border-border" : "border-border opacity-60")
      }
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
          <Building2 className="h-4 w-4 text-primary" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-foreground">{sede.name}</p>
            <span
              className={
                sede.is_active
                  ? "inline-flex items-center rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary"
                  : "inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
              }
            >
              {sede.is_active ? "Activa" : "Inactiva"}
            </span>
          </div>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3 w-3" />
            {ubicacion}
          </p>
          {sede.address && <p className="mt-0.5 text-xs text-muted-foreground">{sede.address}</p>}
        </div>
      </div>

      <div className="flex items-center gap-2">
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
              const res = await setSedeActiveAction({ id: sede.id, isActive: !sede.is_active })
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
          {sede.is_active ? "Desactivar" : "Activar"}
        </Button>
        <Message text={result.error} ok={result.ok} />
      </div>
    </div>
  )
}

export function SedesContent({ sedes, options }: { sedes: SedeCatalogo[]; options: SedeFormOptions }) {
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const editing = editingId ? sedes.find((s) => s.id === editingId) ?? null : null
  const canCreate = options.paises.length > 0

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              {editing ? "Editar sede" : "Nueva sede"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {editing
                ? "Modifica los datos de la sede y guarda los cambios."
                : "Registra una sede operativa y vincúlala a su ciudad / municipio (y barrio si aplica)."}
            </p>
          </div>
          {editing && (
            <Button variant="outline" size="sm" onClick={() => setEditingId(null)} className="gap-2">
              <X className="h-4 w-4" />
              Cancelar
            </Button>
          )}
        </div>

        {editing ? (
          <SedeForm options={options} initial={editing} onDone={() => setEditingId(null)} />
        ) : showCreate ? (
          <SedeForm options={options} onDone={() => setShowCreate(false)} />
        ) : (
          <Button disabled={!canCreate} onClick={() => setShowCreate(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Crear sede
          </Button>
        )}
        {!canCreate && (
          <p className="mt-2 text-xs text-muted-foreground">
            Primero registra departamentos y ciudades / municipios en el catálogo territorial.
          </p>
        )}
      </Card>

      <div className="space-y-2">
        {sedes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay sedes registradas.</p>
        ) : (
          sedes.map((s) => (
            <SedeRow
              key={s.id}
              sede={s}
              onEdit={() => setEditingId(s.id === editingId ? null : s.id)}
            />
          ))
        )}
      </div>
    </div>
  )
}