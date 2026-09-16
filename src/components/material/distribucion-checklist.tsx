"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Check, Loader2, PackageSearch } from "lucide-react"
import { registrarDistribucionAction } from "@/app/actions/material"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { MOTIVO_NO_ENTREGA_OPTIONS, type MotivoNoEntrega } from "@/types/database"

export interface EstudianteChecklistRow {
  alumnoId: string
  nombres: string
  apellidos: string
  entregado: boolean
  motivoNoEntrega: MotivoNoEntrega | null
  notas: string | null
}

interface DistribucionChecklistProps {
  grupoNombre: string
  sedeNombre: string
  materialNombre: string
  materialUnidad: string
  moduloNombre: string
  inventarioSedeId: string | null
  stockSolicitado: number
  stockRecibido: number | null
  estudiantes: EstudianteChecklistRow[]
}

export function DistribucionChecklist({
  grupoNombre,
  sedeNombre,
  materialNombre,
  materialUnidad,
  moduloNombre,
  inventarioSedeId,
  stockSolicitado,
  stockRecibido,
  estudiantes,
}: DistribucionChecklistProps) {
  const router = useRouter()
  const [rows, setRows] = useState<EstudianteChecklistRow[]>(estudiantes)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  function toggleEntregado(alumnoId: string) {
    setError(null)
    setSaved(false)
    setRows((prev) =>
      prev.map((r) =>
        r.alumnoId === alumnoId
          ? { ...r, entregado: !r.entregado, motivoNoEntrega: !r.entregado ? null : r.motivoNoEntrega }
          : r,
      ),
    )
  }

  function setMotivo(alumnoId: string, motivo: MotivoNoEntrega) {
    setSaved(false)
    setRows((prev) => prev.map((r) => (r.alumnoId === alumnoId ? { ...r, motivoNoEntrega: motivo } : r)))
  }

  function setNotas(alumnoId: string, notas: string) {
    setSaved(false)
    setRows((prev) => prev.map((r) => (r.alumnoId === alumnoId ? { ...r, notas: notas || null } : r)))
  }

  function guardar() {
    setError(null)
    setSaved(false)
    setIsPending(true)
    const payload = rows.map((r) => ({
      alumnoId: r.alumnoId,
      entregado: r.entregado,
      motivoNoEntrega: r.entregado ? null : (r.motivoNoEntrega ?? null),
      notas: r.entregado ? null : (r.notas ?? null),
    }))
    void registrarDistribucionAction({ inventarioSedeId: String(inventarioSedeId), distribuciones: payload })
      .then((res) => {
        setIsPending(false)
        if (!res.ok) {
          setError(res.error ?? "No se pudo guardar la distribución.")
          return
        }
        setSaved(true)
        router.refresh()
      })
  }

  const entregados = rows.filter((r) => r.entregado).length
  const sinStock = inventarioSedeId === null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">
          Distribución de material
          <span className="ml-1 font-normal text-muted-foreground">
            · {grupoNombre} ({sedeNombre}) — {materialNombre} ({materialUnidad}) — {moduloNombre}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {sinStock ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <PackageSearch className="h-10 w-10 text-muted-foreground" />
            <p className="max-w-md text-sm text-muted-foreground">
              Este material aún no tiene inventario registrado en la sede. Un coordinador debe
              solicitar y recibir el stock antes de poder registrar la distribución a los estudiantes.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                Solicitado: {stockSolicitado}
              </span>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                Recibido: {stockRecibido ?? 0}
              </span>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                Estudiantes: {rows.length}
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                Entregados: {entregados}
              </span>
            </div>

            {error && (
              <p className="mb-3 rounded-lg border border-destructive-border bg-destructive-bg px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}
            {saved && (
              <p className="mb-3 flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                <Check className="h-4 w-4" /> Distribución guardada.
              </p>
            )}

            {rows.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Este grupo no tiene estudiantes activos.
              </p>
            ) : (
              <div className="space-y-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">Entregado</TableHead>
                      <TableHead>Estudiante</TableHead>
                      <TableHead>Motivo de no entrega</TableHead>
                      <TableHead>Notas</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.alumnoId}>
                        <TableCell>
                          <input
                            type="checkbox"
                            checked={r.entregado}
                            onChange={() => toggleEntregado(r.alumnoId)}
                            className="h-4 w-4 accent-emerald-600"
                            aria-label={`Marcar entrega de ${r.nombres} ${r.apellidos}`}
                          />
                        </TableCell>
                        <TableCell className="font-medium">
                          {r.nombres} {r.apellidos}
                        </TableCell>
                        <TableCell>
                          {!r.entregado && (
                            <select
                              value={r.motivoNoEntrega ?? ""}
                              onChange={(e) => setMotivo(r.alumnoId, e.target.value as MotivoNoEntrega)}
                              className="w-full max-w-xs rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
                            >
                              <option value="" disabled>
                                Selecciona un motivo
                              </option>
                              {MOTIVO_NO_ENTREGA_OPTIONS.map((m) => (
                                <option key={m.value} value={m.value}>
                                  {m.label}
                                </option>
                              ))}
                            </select>
                          )}
                        </TableCell>
                        <TableCell>
                          {!r.entregado && (
                            <Input
                              value={r.notas ?? ""}
                              onChange={(e) => setNotas(r.alumnoId, e.target.value)}
                              placeholder="Observación"
                              className="max-w-xs"
                            />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="flex justify-end gap-2">
                  <Button onClick={guardar} disabled={isPending}>
                    {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Guardar distribución
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}