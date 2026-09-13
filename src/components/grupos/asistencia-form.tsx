"use client"

import { useState, useOptimistic, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Check, Loader2 } from "lucide-react"
import { marcarAsistenciaAction } from "@/app/actions/grupos"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  ASISTENCIA_ESTADOS,
  ASISTENCIA_LABELS,
  type AsistenciaEstado,
} from "@/types/database"

interface AsistenciaView {
  alumnoId: string
  nombres: string
  apellidos: string
}

interface AsistenciaFormProps {
  sesionId: string
  grupoNombre: string
  fecha: string
  alumnos: AsistenciaView[]
  asistencias: Record<string, { estado: AsistenciaEstado; observacion?: string | null }>
}

type Registro = { estado: AsistenciaEstado; observacion?: string | null }

export function AsistenciaForm({ sesionId, grupoNombre, fecha, alumnos, asistencias }: AsistenciaFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const [registros, setRegistros] = useState<Record<string, Registro>>(
    () => Object.fromEntries(alumnos.map((a) => [a.alumnoId, asistencias[a.alumnoId] ?? { estado: "presente", observacion: null }])),
  )

  const [optimisticRegistros, addOptimistic] = useOptimistic<Record<string, Registro>, { alumnoId: string; estado: AsistenciaEstado }>(
    registros,
    (state, action) => ({
      ...state,
      [action.alumnoId]: { ...state[action.alumnoId], estado: action.estado },
    }),
  )

  function setEstado(alumnoId: string, estado: AsistenciaEstado) {
    setError(null)
    startTransition(() => {
      addOptimistic({ alumnoId, estado })
    })
    setRegistros((prev) => ({ ...prev, [alumnoId]: { ...prev[alumnoId], estado } }))
  }

  function guardar() {
    setError(null)
    setSaved(false)
    const filas = Object.entries(registros).map(([alumnoId, r]) => ({
      alumnoId,
      estado: r.estado,
      observacion: r.observacion ?? null,
    }))
    startTransition(async () => {
      const res = await marcarAsistenciaAction({ sesionId, asistencias: filas })
      if (!res.ok) {
        setError(res.error ?? "No se pudo guardar la asistencia.")
        return
      }
      setSaved(true)
      router.refresh()
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">
          Asistencia del día · {grupoNombre}{" "}
          <span className="ml-1 font-normal text-muted-foreground">
            ({new Date(`${fecha}T12:00:00`).toLocaleDateString("es-CO", { day: "2-digit", month: "long" })})
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {error && (
          <p className="mb-3 rounded-lg border border-destructive-border bg-destructive-bg px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        {saved && (
          <p className="mb-3 flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            <Check className="h-4 w-4" /> Asistencia guardada.
          </p>
        )}

        {alumnos.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Este grupo no tiene alumnos activos para la fecha de la sesión.
          </p>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Estudiante</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Observación</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alumnos.map((a) => {
                  const reg = optimisticRegistros[a.alumnoId] ?? { estado: "presente" as AsistenciaEstado, observacion: null }
                  return (
                    <TableRow key={a.alumnoId}>
                      <TableCell className="font-medium">
                        {a.apellidos}, {a.nombres}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {ASISTENCIA_ESTADOS.map((e) => (
                            <button
                              key={e}
                              type="button"
                              onClick={() => setEstado(a.alumnoId, e)}
                              className={
                                "rounded-full px-2.5 py-1 text-xs font-medium transition-colors " +
                                (reg.estado === e
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-muted text-muted-foreground hover:bg-muted/60")
                              }
                            >
                              {ASISTENCIA_LABELS[e]}
                            </button>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <input
                          className="w-full rounded-lg border border-input bg-white px-3 py-1.5 text-sm"
                          placeholder="Observación (opcional)"
                          value={reg.observacion ?? ""}
                          onChange={(ev) =>
                            setRegistros((prev) => ({
                              ...prev,
                              [a.alumnoId]: { ...prev[a.alumnoId], observacion: ev.target.value || null },
                            }))
                          }
                        />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <div className="mt-4 flex justify-end">
              <Button onClick={guardar} disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar asistencia
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}