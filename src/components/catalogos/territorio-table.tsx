"use client"

import { useMemo, useState, useTransition } from "react"
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react"
import {
  createBarrioAction,
  createDepartamentoAction,
  createMunicipioAction,
  createPaisAction,
  setBarrioActiveAction,
  setDepartamentoActiveAction,
  setMunicipioActiveAction,
  setPaisActiveAction,
  updateBarrioAction,
  updateDepartamentoAction,
  updateMunicipioAction,
  updatePaisAction,
} from "@/app/actions/catalogos"
import { PageHeader } from "@/components/dashboard/page-header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { TerritorioRow, TerritorioTableData } from "@/lib/dal/catalogos"
import type { ActionState } from "@/app/actions/catalogos"

type Nivel = "pais" | "departamento" | "ciudad-municipio" | "barrio"

const NIVEL_LABELS: Record<Nivel, string> = {
  pais: "País",
  departamento: "Departamento",
  "ciudad-municipio": "Ciudad / Municipio",
  barrio: "Barrio",
}

const PAGE_SIZE = 8

interface DialogState {
  mode: "create" | "edit"
  nivel: Nivel
  row?: TerritorioRow
  parentId: string | null
  parentLabel: string | null
}

function nameOf(rows: TerritorioRow[], id: string | null): string | null {
  if (!id) return null
  return rows.find((r) => r.id === id)?.name ?? null
}

function EstadoChip({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary">
      Activo
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
      Inactivo
    </span>
  )
}

interface FilterSelectProps {
  label: string
  value: string
  options: TerritorioRow[]
  placeholder: string
  disabled?: boolean
  onChange: (value: string) => void
}

function FilterSelect({ label, value, options, placeholder, disabled, onChange }: FilterSelectProps) {
  return (
    <div>
      <Label
        htmlFor={label}
        className="mb-1 block text-xs font-medium text-muted-foreground"
      >
        {label}
      </Label>
      <Select
        id={label}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </Select>
    </div>
  )
}

function ToggleActive({ row, nivel }: { row: TerritorioRow; nivel: Nivel }) {
  const [result, setResult] = useState<ActionState>({ ok: true })
  const [isPending, startTransition] = useTransition()

  function toggle() {
    startTransition(async () => {
      const isActive = !row.is_active
      let res: ActionState = { ok: true }
      if (nivel === "pais") res = await setPaisActiveAction({ id: row.id, isActive })
      else if (nivel === "departamento") res = await setDepartamentoActiveAction({ id: row.id, isActive })
      else if (nivel === "ciudad-municipio") res = await setMunicipioActiveAction({ id: row.id, isActive })
      else res = await setBarrioActiveAction({ id: row.id, isActive })
      setResult(res)
    })
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant={row.is_active ? "destructive" : "outline"}
        size="sm"
        disabled={isPending}
        onClick={toggle}
        className="gap-2"
      >
        {isPending ? (
          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Power className="h-3.5 w-3.5" />
        )}
        {row.is_active ? "Desactivar" : "Reactivar"}
      </Button>
      {result.error && !result.ok && (
        <p className="text-xs text-destructive">{result.error}</p>
      )}
    </div>
  )
}

interface TerritorioDialogProps {
  dialog: DialogState
  onClose: () => void
}

function TerritorioDialog({ dialog, onClose }: TerritorioDialogProps) {
  const isEdit = dialog.mode === "edit"
  const nivelLabel = NIVEL_LABELS[dialog.nivel]
  const showCode = dialog.nivel === "pais" || dialog.nivel === "departamento"

  const [isActive, setIsActive] = useState<boolean>(dialog.row?.is_active ?? true)
  const [result, setResult] = useState<ActionState>({ ok: true })
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const name = fd.get("nombre")?.toString().trim() ?? ""
    const code = fd.get("codigo")?.toString().trim() ?? ""

    startTransition(async () => {
      let res: ActionState = { ok: true }
      if (isEdit && dialog.row) {
        const id = dialog.row.id
        if (dialog.nivel === "pais") res = await updatePaisAction({ id, name, code, isActive })
        else if (dialog.nivel === "departamento")
          res = await updateDepartamentoAction({ id, name, code: code || null, isActive })
        else if (dialog.nivel === "ciudad-municipio")
          res = await updateMunicipioAction({ id, name, isActive })
        else res = await updateBarrioAction({ id, name, isActive })
      } else {
        const parentId = dialog.parentId ?? ""
        if (dialog.nivel === "pais") res = await createPaisAction({ name, code, isActive })
        else if (dialog.nivel === "departamento")
          res = await createDepartamentoAction({ countryId: parentId, name, code: code || null, isActive })
        else if (dialog.nivel === "ciudad-municipio")
          res = await createMunicipioAction({ departamentoId: parentId, name, isActive })
        else res = await createBarrioAction({ municipioId: parentId, name, isActive })
      }
      setResult(res)
      if (res.ok) onClose()
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl bg-card p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                {isEdit ? "Editar" : "Agregar"} {nivelLabel}
              </h3>
              <p className="text-xs text-muted-foreground">
                {isEdit
                  ? "Actualiza la información del registro territorial."
                  : `Crea un nuevo registro de nivel ${nivelLabel}.`}
              </p>
            </div>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 pointer-coarse:h-11 pointer-coarse:w-11">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="nivel">Nivel</Label>
              <Input id="nivel" value={nivelLabel} readOnly className="mt-1" />
            </div>
            <div>
              <Label htmlFor="pertenece">Pertenece a</Label>
              <Input
                id="pertenece"
                value={dialog.parentLabel ?? "—"}
                readOnly
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="nombre">Nombre</Label>
            <Input
              id="nombre"
              name="nombre"
              required
              minLength={2}
              maxLength={120}
              defaultValue={dialog.row?.name ?? ""}
              placeholder={`Nombre del ${nivelLabel.toLowerCase()}`}
              className="mt-1"
            />
          </div>

          {showCode && (
            <div>
              <Label htmlFor="codigo">Código</Label>
              <Input
                id="codigo"
                name="codigo"
                maxLength={16}
                defaultValue={dialog.row?.code ?? ""}
                placeholder={dialog.nivel === "pais" ? "Ej: CO" : "Opcional"}
                className="mt-1 uppercase"
              />
            </div>
          )}

          <div>
            <Label htmlFor="estado">Estado</Label>
            <Select
              id="estado"
              name="estado"
              value={isActive ? "activo" : "inactivo"}
              onChange={(e) => setIsActive(e.target.value === "activo")}
            >
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
            </Select>
          </div>

          {result.error && !result.ok && (
            <p className="text-sm text-destructive">{result.error}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={isPending} className="gap-2">
              {isPending ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {isEdit ? "Guardar cambios" : `Crear ${nivelLabel.toLowerCase()}`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

function MobileTerritorioCard({
  row,
  nivel,
  onEdit,
}: {
  row: TerritorioRow
  nivel: Nivel
  onEdit: () => void
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold text-foreground">{row.name}</p>
          <p className="text-xs text-muted-foreground">{NIVEL_LABELS[nivel]}</p>
        </div>
        <EstadoChip active={row.is_active} />
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
        <div>
          <p className="text-xs text-muted-foreground">Pertenece a</p>
          <p className="truncate text-foreground">{row.parent ?? "—"}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Código</p>
          <p className="truncate text-foreground">{row.code ?? "—"}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button variant="outline" size="sm" onClick={onEdit} className="gap-2">
          <Pencil className="h-3.5 w-3.5" />
          Editar
        </Button>
        <ToggleActive row={row} nivel={nivel} />
      </div>
    </div>
  )
}

export function TerritorioTable({ data }: { data: TerritorioTableData }) {
  const [paisId, setPaisId] = useState("")
  const [departamentoId, setDepartamentoId] = useState("")
  const [ciudadMunicipioId, setCiudadMunicipioId] = useState("")
  const [barrioId, setBarrioId] = useState("")
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState<DialogState | null>(null)

  const deptosOptions = useMemo(
    () => data.departamentos.filter((d) => d.parentId === paisId),
    [data, paisId]
  )
  const ciudadMunicipioOptions = useMemo(
    () => data.municipios.filter((m) => m.parentId === departamentoId),
    [data, departamentoId]
  )
  const barriosOptions = useMemo(
    () => data.barrios.filter((b) => b.parentId === ciudadMunicipioId),
    [data, ciudadMunicipioId]
  )

  const currentLevel: Nivel =
    barrioId || ciudadMunicipioId
      ? "barrio"
      : departamentoId
        ? "ciudad-municipio"
        : paisId
          ? "departamento"
          : "pais"

  const rows = useMemo(() => {
    if (barrioId) return data.barrios.filter((b) => b.id === barrioId)
    if (ciudadMunicipioId) return data.barrios.filter((b) => b.parentId === ciudadMunicipioId)
    if (departamentoId) return data.municipios.filter((m) => m.parentId === departamentoId)
    if (paisId) return data.departamentos.filter((d) => d.parentId === paisId)
    return data.paises
  }, [data, paisId, departamentoId, ciudadMunicipioId, barrioId])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pagedRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  function handlePais(v: string) {
    setPaisId(v)
    setDepartamentoId("")
    setCiudadMunicipioId("")
    setBarrioId("")
    setPage(1)
  }
  function handleDepartamento(v: string) {
    setDepartamentoId(v)
    setCiudadMunicipioId("")
    setBarrioId("")
    setPage(1)
  }
  function handleCiudadMunicipio(v: string) {
    setCiudadMunicipioId(v)
    setBarrioId("")
    setPage(1)
  }
  function handleBarrio(v: string) {
    setBarrioId(v)
    setPage(1)
  }
  function limpiarFiltros() {
    setPaisId("")
    setDepartamentoId("")
    setCiudadMunicipioId("")
    setBarrioId("")
    setPage(1)
  }

  function openCreate() {
    let parentId: string | null = null
    let parentLabel: string | null = null
    if (currentLevel === "departamento") {
      parentId = paisId
      parentLabel = nameOf(data.paises, paisId)
    } else if (currentLevel === "ciudad-municipio") {
      parentId = departamentoId
      parentLabel = nameOf(deptosOptions, departamentoId)
    } else if (currentLevel === "barrio") {
      parentId = ciudadMunicipioId
      parentLabel = nameOf(ciudadMunicipioOptions, ciudadMunicipioId)
    }
    setDialog({
      mode: "create",
      nivel: currentLevel,
      parentId,
      parentLabel,
    })
  }

  function openEdit(row: TerritorioRow) {
    setDialog({
      mode: "edit",
      nivel: currentLevel,
      row,
      parentId: row.parentId,
      parentLabel: row.parent,
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Territorio"
        description="Catálogo geográfico País → Departamento → Ciudad / Municipio → Barrio"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Territorio" },
        ]}
        action={
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" />
            Agregar {NIVEL_LABELS[currentLevel]}
          </Button>
        }
      />

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <FilterSelect
            label="País"
            value={paisId}
            options={data.paises}
            placeholder="Todos los países"
            onChange={handlePais}
          />
          <FilterSelect
            label="Departamento"
            value={departamentoId}
            options={deptosOptions}
            placeholder={paisId ? "Todos los departamentos" : "Selecciona un país"}
            disabled={!paisId}
            onChange={handleDepartamento}
          />
          <FilterSelect
            label="Ciudad / Municipio"
            value={ciudadMunicipioId}
            options={ciudadMunicipioOptions}
            placeholder={departamentoId ? "Todas las ciudades / municipios" : "Selecciona un departamento"}
            disabled={!departamentoId}
            onChange={handleCiudadMunicipio}
          />
          <FilterSelect
            label="Barrio"
            value={barrioId}
            options={barriosOptions}
            placeholder={ciudadMunicipioId ? "Todos los barrios" : "Selecciona una ciudad / municipio"}
            disabled={!ciudadMunicipioId}
            onChange={handleBarrio}
          />
          <div className="flex items-end">
            <Button type="button" variant="outline" onClick={limpiarFiltros} className="gap-2">
              <RotateCcw className="h-3.5 w-3.5" />
              Limpia filtros
            </Button>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {pagedRows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-10 text-center">
            <MapPin className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              No hay registros en este nivel.
            </p>
          </div>
        ) : (
          <>
            <div className="md:hidden">
              <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
                {pagedRows.map((row) => (
                  <MobileTerritorioCard
                    key={row.id}
                    row={row}
                    nivel={currentLevel}
                    onEdit={() => openEdit(row)}
                  />
                ))}
              </div>
            </div>

            <div className="hidden overflow-x-auto md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Nivel</TableHead>
                    <TableHead>Pertenece a</TableHead>
                    <TableHead className="hidden lg:table-cell">Código</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="sticky right-0 bg-muted text-right shadow-[inset_10px_0_10px_-10px_rgba(15,23,42,0.15)]">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagedRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium text-foreground">
                        {row.name}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {NIVEL_LABELS[currentLevel]}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {row.parent ?? "—"}
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground lg:table-cell">
                        {row.code ?? "—"}
                      </TableCell>
                      <TableCell>
                        <EstadoChip active={row.is_active} />
                      </TableCell>
                      <TableCell className="sticky right-0 bg-card text-right shadow-[inset_10px_0_10px_-10px_rgba(15,23,42,0.15)]">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(row)}
                            className="gap-2"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Editar
                          </Button>
                          <ToggleActive key={row.id} row={row} nivel={currentLevel} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {rows.length > PAGE_SIZE && (
              <div className="flex items-center justify-between border-t border-border px-5 py-3">
                <p className="text-xs text-muted-foreground">
                  Página {safePage} de {totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="gap-1"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="gap-1"
                  >
                    Siguiente
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {dialog && <TerritorioDialog dialog={dialog} onClose={() => setDialog(null)} />}
    </div>
  )
}