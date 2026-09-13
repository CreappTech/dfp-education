"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2, UserPlus } from "lucide-react"
import {
  asignarAlumnoAGrupoAction,
  retirarAlumnoDeGrupoAction,
  registrarReemplazoAction,
  cerrarGrupoAction,
} from "@/app/actions/grupos"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import { REEMPLAZO_MOTIVO_OPTIONS, type GrupoEstado } from "@/types/database"
import { hoyColombia } from "@/lib/hoy"

interface AlumnoView {
  id: string
  alumnoId: string
  nombres: string
  apellidos: string
  fechaIngreso: string
  fechaSalida: string | null
}

interface GrupoManagerProps {
  grupoId: string
  estado: GrupoEstado
  cupo: number | null
  alumnos: AlumnoView[]
  alumnosDisponibles: { id: string; nombres: string; apellidos: string }[]
  tutores: { id: string; name: string }[]
}

function fecha(iso: string): string {
  const d = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" })
}

export function GrupoManager({ grupoId, estado, cupo, alumnos, alumnosDisponibles, tutores }: GrupoManagerProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [alumnoSel, setAlumnoSel] = useState("")
  const [showReemplazo, setShowReemplazo] = useState(false)

  const activo = estado === "activo"
  const activos = alumnos.filter((a) => !a.fechaSalida).length
  const pleno = cupo !== null && activos >= cupo

  function retirar(alumnoId: string) {
    setError(null)
    startTransition(async () => {
      const res = await retirarAlumnoDeGrupoAction({ grupoId, alumnoId })
      if (!res.ok) setError(res.error ?? "No se pudo retirar el alumno.")
      else router.refresh()
    })
  }

  function agregar(e: React.FormEvent) {
    e.preventDefault()
    if (!alumnoSel) return
    setError(null)
    startTransition(async () => {
      const res = await asignarAlumnoAGrupoAction({
        grupoId,
        alumnoId: alumnoSel,
        fechaIngreso: hoyColombia(),
      })
      if (!res.ok) setError(res.error ?? "No se pudo asignar el alumno.")
      else {
        setAlumnoSel("")
        router.refresh()
      }
    })
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-sm font-semibold">
          Alumnos del grupo ({activos} activos{cupo !== null ? ` de ${cupo}` : ""})
        </CardTitle>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!activo}
            onClick={() => setShowReemplazo(true)}
            title={activo ? "Registrar reemplazo puntual" : "El grupo está cerrado"}
          >
            Registrar reemplazo puntual
          </Button>
          {activo && (
            <Button
              variant="destructive"
              size="sm"
              disabled={isPending}
              onClick={() => {
                if (!window.confirm("¿Cerrar este grupo? El histórico se conserva.")) return
                setError(null)
                startTransition(async () => {
                  const res = await cerrarGrupoAction({ grupoId })
                  if (!res.ok) setError(res.error ?? "No se pudo cerrar el grupo.")
                  else router.refresh()
                })
              }}
            >
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Cerrar grupo
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {error && (
          <p className="mb-3 rounded-lg border border-destructive-border bg-destructive-bg px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        {activo && pleno && (
          <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            El grupo alcanzó su cupo de {cupo} alumnos. Retira a un alumno antes de asignar otro.
          </p>
        )}

        {activo && !pleno && alumnosDisponibles.length > 0 && (
          <form onSubmit={agregar} className="mb-4 flex flex-wrap items-end gap-2">
            <div className="min-w-56 flex-1 space-y-1.5">
              <Label htmlFor="alumno-sel">Agregar alumno</Label>
              <Select
                id="alumno-sel"
                value={alumnoSel}
                onChange={(e) => setAlumnoSel(e.target.value)}
              >
                <option value="">Selecciona un alumno disponible</option>
                {alumnosDisponibles.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.apellidos}, {a.nombres}
                  </option>
                ))}
              </Select>
            </div>
            <Button type="submit" disabled={!alumnoSel || isPending}>
              {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
              Asignar
            </Button>
          </form>
        )}

        {alumnos.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Este grupo no tiene alumnos.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Estudiante</TableHead>
                <TableHead>Ingreso</TableHead>
                <TableHead>Salida</TableHead>
                {activo && <TableHead className="text-right">Acción</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {alumnos.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">
                    {a.apellidos}, {a.nombres}
                  </TableCell>
                  <TableCell>{fecha(a.fechaIngreso)}</TableCell>
                  <TableCell>{a.fechaSalida ? fecha(a.fechaSalida) : "—"}</TableCell>
                  {activo && (
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        disabled={isPending}
                        onClick={() => retirar(a.alumnoId)}
                      >
                        Retirar
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      {showReemplazo && (
        <RegistrarReemplazo
          grupoId={grupoId}
          tutores={tutores}
          onClose={() => setShowReemplazo(false)}
        />
      )}
    </Card>
  )
}

function RegistrarReemplazo({
  grupoId,
  tutores,
  onClose,
}: {
  grupoId: string
  tutores: { id: string; name: string }[]
  onClose: () => void
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [fecha, setFecha] = useState(hoyColombia())
  const [titularId, setTitularId] = useState("")
  const [suplenteId, setSuplenteId] = useState("")
  const [motivo, setMotivo] = useState<"incapacidad" | "permiso" | "otro">("permiso")

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const res = await registrarReemplazoAction({
        grupoId,
        fecha,
        tutorTitularId: titularId,
        tutorSuplenteId: suplenteId,
        motivo,
      })
      if (!res.ok) setError(res.error ?? "No se pudo registrar el reemplazo.")
      else {
        onClose()
        router.refresh()
      }
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-4 text-base font-semibold text-foreground">Reemplazo puntual de tutor</h3>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="r-fecha">Fecha</Label>
            <Input id="r-fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="r-titular">Tutor titular</Label>
            <Select id="r-titular" value={titularId} onChange={(e) => setTitularId(e.target.value)} required>
              <option value="" disabled>
                Selecciona el titular
              </option>
              {tutores.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="r-suplente">Tutor suplente</Label>
            <Select id="r-suplente" value={suplenteId} onChange={(e) => setSuplenteId(e.target.value)} required>
              <option value="" disabled>
                Selecciona el suplente
              </option>
              {tutores.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="r-motivo">Motivo</Label>
            <Select id="r-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value as typeof motivo)}>
              {REEMPLAZO_MOTIVO_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          {error && (
            <p className="rounded-lg border border-destructive-border bg-destructive-bg px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Registrar
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}