"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2, UserCheck, UserX } from "lucide-react"
import { asignarTutorAGrupoAction, finalizarAsignacionAction } from "@/app/actions/grupos"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { AsignacionVigenteRow } from "@/lib/dal"
import type { GrupoPlaneacion } from "@/components/grupos/planeacion-manager"
import { hoyColombia } from "@/lib/hoy"

interface AsignacionManualProps {
  grupos: GrupoPlaneacion[]
  tutores: { id: string; name: string }[]
  asignaciones: AsignacionVigenteRow[]
}

function fechaCorta(iso: string): string {
  const d = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" })
}

export function AsignacionManual({ grupos, tutores, asignaciones }: AsignacionManualProps) {
  const asignadoIds = new Set(asignaciones.map((a) => a.grupoId))
  const sinAsignar = grupos
    .filter((g) => !asignadoIds.has(g.id))
    .sort((a, b) => (a.programaNombre ?? "").localeCompare(b.programaNombre ?? ""))

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Grupos sin tutor asignado</CardTitle>
        </CardHeader>
        <CardContent>
          {sinAsignar.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Todos los grupos activos ya tienen un tutor asignado. Finaliza una asignación para liberar un grupo.
            </p>
          ) : tutores.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay tutores de grupo activos en tu alcance para asignar.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Grupo</TableHead>
                  <TableHead>Sede</TableHead>
                  <TableHead>Programa</TableHead>
                  <TableHead>Tutor</TableHead>
                  <TableHead>Desde</TableHead>
                  <TableHead>Hasta (opcional)</TableHead>
                  <TableHead className="text-right">Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sinAsignar.map((g) => (
                  <FilaAsignacion key={g.id} grupo={g} tutores={tutores} />
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">
            Asignaciones vigentes ({asignaciones.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {asignaciones.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay asignaciones manuales vigentes.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Grupo</TableHead>
                  <TableHead>Sede · Programa</TableHead>
                  <TableHead>Tutor</TableHead>
                  <TableHead>Desde</TableHead>
                  <TableHead className="text-right">Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {asignaciones.map((a) => (
                  <FilaVigente key={a.id} asignacion={a} />
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function FilaAsignacion({
  grupo,
  tutores,
}: {
  grupo: GrupoPlaneacion
  tutores: { id: string; name: string }[]
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [tutorId, setTutorId] = useState("")
  const [inicio, setInicio] = useState(hoyColombia())
  const [fin, setFin] = useState("")

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!tutorId) {
      setError("Selecciona un tutor.")
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await asignarTutorAGrupoAction({
        grupoId: grupo.id,
        tutorId,
        fechaInicio: inicio,
        fechaFin: fin === "" ? undefined : fin,
      })
      if (!res.ok) {
        setError(res.error ?? "No se pudo asignar el tutor.")
        return
      }
      setTutorId("")
      setFin("")
      router.refresh()
    })
  }

  return (
    <TableRow>
      <TableCell className="font-medium">{grupo.nombre}</TableCell>
      <TableCell>{grupo.sedeNombre}</TableCell>
      <TableCell>{grupo.programaNombre ?? "—"}</TableCell>
      <TableCell className="min-w-52">
        <Select value={tutorId} onChange={(e) => setTutorId(e.target.value)}>
          <option value="" disabled>
            Selecciona tutor
          </option>
          {tutores.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
        {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
      </TableCell>
      <TableCell>
        <Input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} required />
      </TableCell>
      <TableCell>
        <Input
          type="date"
          value={fin}
          onChange={(e) => setFin(e.target.value)}
          min={inicio}
          placeholder="Sin final"
        />
      </TableCell>
      <TableCell className="text-right">
        <Button size="sm" type="submit" disabled={!tutorId || isPending} onClick={submit}>
          {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserCheck className="mr-2 h-4 w-4" />}
          Asignar
        </Button>
      </TableCell>
    </TableRow>
  )
}

function FilaVigente({ asignacion }: { asignacion: AsignacionVigenteRow }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function finalizar() {
    if (!window.confirm(`¿Finalizar la asignación de ${asignacion.tutorNombre} en "${asignacion.grupoNombre}"?`)) return
    setError(null)
    startTransition(async () => {
      const res = await finalizarAsignacionAction({ asignacionId: asignacion.id })
      if (!res.ok) setError(res.error ?? "No se pudo finalizar la asignación.")
      else router.refresh()
    })
  }

  return (
    <TableRow>
      <TableCell className="font-medium">{asignacion.grupoNombre}</TableCell>
      <TableCell>
        {asignacion.sedeNombre} · {asignacion.programaNombre}
      </TableCell>
      <TableCell>{asignacion.tutorNombre}</TableCell>
      <TableCell>{fechaCorta(asignacion.fechaInicio)}</TableCell>
      <TableCell className="text-right">
        <Button
          size="sm"
          variant="ghost"
          className="text-destructive"
          disabled={isPending}
          onClick={finalizar}
        >
          {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserX className="mr-2 h-4 w-4" />}
          Finalizar
        </Button>
        {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
      </TableCell>
    </TableRow>
  )
}