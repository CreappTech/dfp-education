"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, Loader2 } from "lucide-react"
import {
  crearCicloRotacionAction,
  previsualizarRotacionAction,
  confirmarRotacionAction,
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
import type { PropuestaRotacion } from "@/types/database"
import { calcularAdvertencia } from "@/lib/rotacion"
import { hoyColombia } from "@/lib/hoy"

interface RotacionWizardProps {
  tutores: { id: string; name: string }[]
  grupos: { id: string; nombre: string; sedeNombre: string; programaId: string }[]
  programas: { id: string; name: string }[]
  programaIdPorDefecto?: string | null
}

function fechaCorta(iso: string): string {
  const d = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("es-CO", { day: "2-digit", month: "short" })
}

export function RotacionWizard({ tutores, grupos, programas, programaIdPorDefecto }: RotacionWizardProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const [programaId, setProgramaId] = useState(programaIdPorDefecto ?? "")
  const [numTutores, setNumTutores] = useState(Math.min(4, Math.max(tutores.length, 0)))
  const [tutoresSel, setTutoresSel] = useState<string[]>(() => tutores.slice(0, Math.min(4, tutores.length)).map((t) => t.id))
  const [duracionSemanas, setDuracionSemanas] = useState(4)
  const [fechaInicioCiclo, setFechaInicioCiclo] = useState(hoyColombia())
  const [gruposSel, setGruposSel] = useState<string[]>([])
  const [numPeriodos, setNumPeriodos] = useState(8)

  const [cicloId, setCicloId] = useState<string | null>(null)
  const [propuesta, setPropuesta] = useState<PropuestaRotacion[] | null>(null)
  const [confirmados, setConfirmados] = useState<number | null>(null)

  const gruposPrograma = grupos.filter((g) => !programaId || g.programaId === programaId)
  const numTutoresValido = Math.max(2, Math.min(numTutores, tutores.length))
  const gNum = gruposPrograma.length
  const tNum = numTutoresValido
  const g = tNum > 0 && gNum > 0 ? calcularAdvertencia(tNum, gNum).g : 1
  const necesitaAdvertencia = g > 1

  const tutorNombre = (id: string) => tutores.find((t) => t.id === id)?.name ?? "—"

  function setTutor(index: number, id: string) {
    setTutoresSel((prev) => {
      const next = [...prev]
      next[index] = id
      return next
    })
  }

  function toggleGrupo(id: string) {
    setGruposSel((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  function generar(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setPropuesta(null)
    setConfirmados(null)
    const tutoresOrdenados = tutoresSel
      .filter(Boolean)
      .map((id, i) => ({ tutorId: id, orden: i + 1 }))
    if (tutoresOrdenados.length < 2) {
      setError("Configura al menos 2 tutores en orden.")
      return
    }
    if (gruposSel.length < 1) {
      setError("Selecciona al menos un grupo.")
      return
    }
    if (!programaId) {
      setError("Selecciona el programa.")
      return
    }

    startTransition(async () => {
      const creadoCiclo = await crearCicloRotacionAction({
        programaId,
        duracionSemanas,
        fechaInicioCiclo,
        tutores: tutoresOrdenados,
      })
      if (!creadoCiclo.ok) {
        setError(creadoCiclo.error ?? "No se pudo crear el ciclo de rotación.")
        return
      }
      const idCiclo = String(creadoCiclo.data)
      const prev = await previsualizarRotacionAction({
        cicloId: idCiclo,
        grupoIds: gruposSel,
        numPeriodos,
      })
      if (!prev.ok) {
        setError(prev.error ?? "No se pudo previsualizar la rotación.")
        return
      }
      setCicloId(idCiclo)
      setPropuesta(prev.data as PropuestaRotacion[])
    })
  }

  function confirmar() {
    if (!cicloId) return
    setError(null)
    startTransition(async () => {
      const res = await confirmarRotacionAction({
        cicloId,
        grupoIds: gruposSel,
        numPeriodos,
      })
      if (!res.ok) {
        setError(res.error ?? "No se pudo confirmar la rotación.")
        return
      }
      setConfirmados(Number(res.data ?? 0))
      router.refresh()
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Configurar rotación de tutores</CardTitle>
      </CardHeader>
      <CardContent>
        {error && (
          <p className="mb-4 rounded-lg border border-destructive-border bg-destructive-bg px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <form onSubmit={generar} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="r-prog">Programa</Label>
              <Select
                id="r-prog"
                value={programaId}
                onChange={(e) => setProgramaId(e.target.value)}
                required
                disabled={!!programaIdPorDefecto}
              >
                <option value="" disabled>
                  Selecciona un programa
                </option>
                {programas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-duracion">Duración del periodo (semanas)</Label>
              <Input
                id="r-duracion"
                type="number"
                min={1}
                max={52}
                value={duracionSemanas}
                onChange={(e) => setDuracionSemanas(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-inicio">Fecha de inicio del ciclo</Label>
              <Input
                id="r-inicio"
                type="date"
                value={fechaInicioCiclo}
                onChange={(e) => setFechaInicioCiclo(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-numt">Número de tutores (N)</Label>
              <Input
                id="r-numt"
                type="number"
                min={2}
                max={Math.max(tutores.length, 2)}
                value={numTutores}
                onChange={(e) => {
                  const n = Math.max(2, Math.min(Number(e.target.value), Math.max(tutores.length, 2)))
                  setNumTutores(n)
                  setTutoresSel((prev) => {
                    const next = tutores.slice(0, n).map((t) => t.id)
                    for (let i = 0; i < Math.min(prev.length, n); i++) if (prev[i]) next[i] = prev[i]
                    return next
                  })
                }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Tutores en orden de rotación</Label>
            {Array.from({ length: numTutoresValido }).map((_, i) => (
              <Select
                key={i}
                value={tutoresSel[i] ?? ""}
                onChange={(e) => setTutor(i, e.target.value)}
              >
                <option value="">Tutor #{i + 1}</option>
                {tutores.map((t) => (
                  <option key={t.id} value={t.id} disabled={tutoresSel.includes(t.id) && tutoresSel[i] !== t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            ))}
          </div>

          <div className="space-y-2">
            <Label>Grupos a rotar ({gruposPrograma.length} en el programa)</Label>
            {gruposPrograma.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Este programa no tiene grupos activos. Crea grupos antes de configurar la rotación.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {gruposPrograma.map((gp) => (
                  <label
                    key={gp.id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
                  >
                    <input
                      type="checkbox"
                      checked={gruposSel.includes(gp.id)}
                      onChange={() => toggleGrupo(gp.id)}
                      className="h-4 w-4"
                    />
                    <span className="font-medium">{gp.nombre}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{gp.sedeNombre}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="r-periodos">Periodos a rotar</Label>
            <Input
              id="r-periodos"
              type="number"
              min={1}
              max={52}
              value={numPeriodos}
              onChange={(e) => setNumPeriodos(Number(e.target.value))}
            />
          </div>

          {necesitaAdvertencia && tNum > 0 && gNum > 0 && (
            <p className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                gcd({tNum}, {gNum}) = {g} &gt; 1: la rotación NO cubre todos los pares.
                Con {tNum} tutores y {gNum} grupos se requieren{" "}
                <strong>{tNum / g} periodos</strong> para cobertura total de tutores, y cada
                grupo verá <strong>{gNum / g} tutores distintos</strong>.
              </span>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={isPending || gruposSel.length === 0}>
              {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Crear ciclo y generar propuesta
            </Button>
            {cicloId && propuesta && confirmados === null && (
              <Button type="button" variant="outline" onClick={confirmar} disabled={isPending}>
                Confirmar rotación ({propuesta.length} asignaciones)
              </Button>
            )}
          </div>
        </form>

        {confirmados !== null && (
          <p className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Rotación confirmada: {confirmados} asignaciones de tutor aplicadas y ciclo cerrado.
          </p>
        )}

        {propuesta && propuesta.length > 0 && (
          <div className="mt-6 overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Grupo</TableHead>
                  <TableHead>Tutor</TableHead>
                  <TableHead>Desde</TableHead>
                  <TableHead>Hasta</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {propuesta.map((p, i) => {
                  const gp = grupos.find((x) => x.id === p.grupo_id)
                  return (
                    <TableRow key={`${p.grupo_id}-${p.fecha_inicio}-${i}`}>
                      <TableCell className="font-medium">{gp?.nombre ?? p.grupo_id.slice(0, 8)}</TableCell>
                      <TableCell>{tutorNombre(p.tutor_id)}</TableCell>
                      <TableCell>{fechaCorta(p.fecha_inicio)}</TableCell>
                      <TableCell>{fechaCorta(p.fecha_fin)}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <p className="mt-2 text-xs text-muted-foreground">
              Vista previa generada por <code>previsualizar_rotacion</code> — no modifica datos.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}