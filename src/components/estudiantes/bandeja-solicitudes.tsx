"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, Check, CheckCircle2, Loader2, X, XCircle } from "lucide-react"
import { cambiarEstadoSolicitudAction } from "@/app/actions/solicitudes"
import { Button } from "@/components/ui/button"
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
import {
  SOLICITUD_ESTADO_COLORS,
  SOLICITUD_ESTADO_LABELS,
  SOLICITUD_ESTADOS,
  type SolicitudBandejaRow,
  type SolicitudEstado,
} from "@/types/database"

export interface BandejaSedesOption {
  id: string
  name: string
}

interface BandejaSolicitudesProps {
  solicitudes: SolicitudBandejaRow[]
  sedes: BandejaSedesOption[]
  estado?: string
  sedeId?: string
}

function edadDe(fecha: string): number {
  const nacimiento = new Date(`${fecha}T12:00:00`)
  const hoy = new Date()
  let edad = hoy.getFullYear() - nacimiento.getFullYear()
  const m = hoy.getMonth() - nacimiento.getMonth()
  if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) edad--
  return edad
}

function formatearFecha(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" })
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string
  children: React.ReactNode
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function DetalleSolicitud({ solicitud, onClose }: { solicitud: SolicitudBandejaRow; onClose: () => void }) {
  const c = solicitud.consentimientos ?? []
  return (
    <Modal title="Detalle de la solicitud" onClose={onClose}>
      <dl className="space-y-2 text-sm">
        <div className="grid grid-cols-2 gap-2">
          <dt className="text-muted-foreground">Nombre</dt>
          <dd className="text-right font-medium">{solicitud.nombres} {solicitud.apellidos}</dd>
          <dt className="text-muted-foreground">Documento</dt>
          <dd className="text-right">{solicitud.tipo_documento} {solicitud.numero_documento}</dd>
          <dt className="text-muted-foreground">Edad</dt>
          <dd className="text-right">{edadDe(solicitud.fecha_nacimiento)} años {solicitud.menor_edad ? "(menor)" : ""}</dd>
          <dt className="text-muted-foreground">Teléfono</dt>
          <dd className="text-right">{solicitud.telefono ?? "—"}</dd>
          <dt className="text-muted-foreground">Correo</dt>
          <dd className="text-right break-all">{solicitud.correo ?? "—"}</dd>
          <dt className="text-muted-foreground">Residencia</dt>
          <dd className="text-right">{solicitud.direccion ?? "—"}</dd>
          <dt className="text-muted-foreground">Sede</dt>
          <dd className="text-right">{solicitud.sedes?.name ?? "—"}</dd>
          <dt className="text-muted-foreground">Programa</dt>
          <dd className="text-right">{solicitud.programas?.name ?? "—"}</dd>
          <dt className="text-muted-foreground">Vía</dt>
          <dd className="text-right">{solicitud.via === "interna" ? "Interna" : "Pública"}</dd>
          <dt className="text-muted-foreground">Recibida</dt>
          <dd className="text-right">{formatearFecha(solicitud.created_at)}</dd>
          <dt className="text-muted-foreground">Acudiente</dt>
          <dd className="text-right">
            {solicitud.acudiente_nombre
              ? `${solicitud.acudiente_nombre}${solicitud.acudiente_parentesco ? ` (${solicitud.acudiente_parentesco})` : ""}`
              : "—"}
          </dd>
          <dt className="text-muted-foreground">Consentimiento</dt>
          <dd className="text-right">
            {c.length === 2 ? (
              <span className="text-emerald-700">{c[0]?.version_texto ?? "v1"} · ambos firmados</span>
            ) : (
              "—"
            )}
          </dd>
        </div>
        {solicitud.motivo_rechazo ? (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-800">
            <strong>Motivo del rechazo:</strong> {solicitud.motivo_rechazo}
          </div>
        ) : null}
      </dl>
      <div className="mt-5 flex justify-end">
        <Button type="button" variant="outline" onClick={onClose}>Cerrar</Button>
      </div>
    </Modal>
  )
}

function ConfirmarModal({ solicitud, onClose }: { solicitud: SolicitudBandejaRow; onClose: () => void }) {
  const [result, setResult] = useState<{ ok: boolean; error?: string }>({ ok: true })
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function confirmar() {
    startTransition(async () => {
      const res = await cambiarEstadoSolicitudAction({
        solicitudId: solicitud.id,
        nuevoEstado: "confirmado",
      })
      setResult(res)
      if (res.ok) {
        router.refresh()
        onClose()
      }
    })
  }

  return (
    <Modal title="Confirmar solicitud" onClose={onClose}>
      <p className="text-sm text-muted-foreground">
        Al confirmar, la solicitud de <strong className="text-foreground">{solicitud.nombres} {solicitud.apellidos}</strong>{" "}
        quedará aprobada y el participante pasará a la fase de matrícula del programa.
      </p>
      {result.error ? (
        <p className="mt-3 flex items-start gap-2 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {result.error}
        </p>
      ) : null}
      <div className="mt-5 flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>Cancelar</Button>
        <Button type="button" onClick={confirmar} disabled={isPending} className="gap-2">
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          Confirmar
        </Button>
      </div>
    </Modal>
  )
}

function RechazarModal({ solicitud, onClose }: { solicitud: SolicitudBandejaRow; onClose: () => void }) {
  const [motivo, setMotivo] = useState("")
  const [result, setResult] = useState<{ ok: boolean; error?: string }>({ ok: true })
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function rechazar() {
    startTransition(async () => {
      const res = await cambiarEstadoSolicitudAction({
        solicitudId: solicitud.id,
        nuevoEstado: "rechazado",
        motivo,
      })
      setResult(res)
      if (res.ok) {
        router.refresh()
        onClose()
      }
    })
  }

  return (
    <Modal title="Rechazar solicitud" onClose={onClose}>
      <p className="text-sm text-muted-foreground">
        La solicitud de <strong className="text-foreground">{solicitud.nombres} {solicitud.apellidos}</strong>{" "}
        quedará rechazada. El motivo es obligatorio.
      </p>
      <div className="mt-4">
        <Label htmlFor="motivo-rechazo">Motivo del rechazo</Label>
        <textarea
          id="motivo-rechazo"
          className="mt-1 w-full resize-y rounded-lg border border-input bg-white px-3 py-2 text-sm text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          rows={3}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="Ej.: Documento adulterado / participante fuera del rango de edad…"
          required
        />
      </div>
      {result.error ? (
        <p className="mt-3 flex items-start gap-2 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {result.error}
        </p>
      ) : null}
      <div className="mt-5 flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>Cancelar</Button>
        <Button
          type="button"
          variant="destructive"
          onClick={rechazar}
          disabled={isPending || !motivo.trim()}
          className="gap-2"
        >
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
          Rechazar
        </Button>
      </div>
    </Modal>
  )
}

function SolicitudActions({
  s,
  onVer,
  onConfirmar,
  onRechazar,
}: {
  s: SolicitudBandejaRow
  onVer: () => void
  onConfirmar: () => void
  onRechazar: () => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={onVer}>
        Ver
      </Button>
      {s.estado === "pendiente" ? (
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1 text-emerald-700 hover:text-emerald-800"
            onClick={onConfirmar}
          >
            <Check className="h-3.5 w-3.5" /> Confirmar
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1 text-red-700 hover:text-red-800"
            onClick={onRechazar}
          >
            <X className="h-3.5 w-3.5" /> Rechazar
          </Button>
        </>
      ) : null}
    </div>
  )
}

function MobileSolicitudCard({
  s,
  onVer,
  onConfirmar,
  onRechazar,
}: {
  s: SolicitudBandejaRow
  onVer: () => void
  onConfirmar: () => void
  onRechazar: () => void
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold text-foreground">
            {s.nombres} {s.apellidos}
          </p>
          <p className="text-xs text-muted-foreground">
            {edadDe(s.fecha_nacimiento)} años · {s.numero_documento} ({s.tipo_documento})
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {s.sedes?.name ?? "—"}
            {s.programas?.name ? ` · ${s.programas.name}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${SOLICITUD_ESTADO_COLORS[s.estado]}`}
          >
            {SOLICITUD_ESTADO_LABELS[s.estado]}
          </span>
          <span
            className={
              s.via === "publica"
                ? "inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                : "inline-flex rounded-full bg-[#EFF4FF] px-2 py-0.5 text-xs text-primary"
            }
          >
            {s.via === "publica" ? "Pública" : "Interna"}
          </span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Recibida: {formatearFecha(s.created_at)}</p>
      <div className="flex justify-end">
        <SolicitudActions
          s={s}
          onVer={onVer}
          onConfirmar={onConfirmar}
          onRechazar={onRechazar}
        />
      </div>
    </div>
  )
}

export function BandejaSolicitudes({ solicitudes, sedes, estado, sedeId }: BandejaSolicitudesProps) {
  const router = useRouter()
  const [ver, setVer] = useState<SolicitudBandejaRow | null>(null)
  const [confirmar, setConfirmar] = useState<SolicitudBandejaRow | null>(null)
  const [rechazar, setRechazar] = useState<SolicitudBandejaRow | null>(null)

  const estadoValido = (SOLICITUD_ESTADOS as string[]).includes(estado ?? "") ? (estado as SolicitudEstado) : undefined

  function filtrarPorEstado(next: "todos" | SolicitudEstado) {
    const params = new URLSearchParams()
    if (next !== "todos") params.set("estado", next)
    if (sedeId) params.set("sede", sedeId)
    const qs = params.toString()
    router.push(`/dashboard/estudiantes${qs ? `?${qs}` : ""}`)
  }

  function filtrarPorSede(next: string) {
    const params = new URLSearchParams()
    if (estadoValido) params.set("estado", estadoValido)
    if (next) params.set("sede", next)
    const qs = params.toString()
    router.push(`/dashboard/estudiantes${qs ? `?${qs}` : ""}`)
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-4 border-b border-border p-5">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={!estadoValido ? "bg-primary text-primary-foreground" : ""}
            onClick={() => filtrarPorEstado("todos")}
          >
            Todos
          </Button>
          {SOLICITUD_ESTADOS.map((e) => (
            <Button
              key={e}
              type="button"
              variant="ghost"
              size="sm"
              className={estadoValido === e ? "bg-primary text-primary-foreground" : ""}
              onClick={() => filtrarPorEstado(e)}
            >
              {SOLICITUD_ESTADO_LABELS[e]}
            </Button>
          ))}
        </div>
        <div className="ml-auto w-full sm:w-56">
          <Select value={sedeId ?? ""} onChange={(e) => filtrarPorSede(e.target.value)}>
            <option value="">Todas las sedes</option>
            {sedes.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
        </div>
      </div>

      {solicitudes.length === 0 ? (
        <div className="p-12 text-center">
          <p className="text-sm text-muted-foreground">No hay solicitudes para los filtros seleccionados.</p>
        </div>
      ) : (
        <>
          <div className="md:hidden">
            <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
              {solicitudes.map((s) => (
                <MobileSolicitudCard
                  key={s.id}
                  s={s}
                  onVer={() => setVer(s)}
                  onConfirmar={() => setConfirmar(s)}
                  onRechazar={() => setRechazar(s)}
                />
              ))}
            </div>
          </div>

          <div className="hidden overflow-x-auto md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Participante</TableHead>
                  <TableHead>Documento</TableHead>
                  <TableHead>Sede / Programa</TableHead>
                  <TableHead className="hidden lg:table-cell">Vía</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="hidden lg:table-cell">Recibida</TableHead>
                  <TableHead className="sticky right-0 bg-muted text-right shadow-[inset_10px_0_10px_-10px_rgba(15,23,42,0.15)]">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {solicitudes.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <span className="font-medium text-foreground">{s.nombres} {s.apellidos}</span>
                      <span className="block text-xs text-muted-foreground">{edadDe(s.fecha_nacimiento)} años</span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {s.numero_documento}
                      <span className="block text-xs">{s.tipo_documento}</span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {s.sedes?.name ?? "—"}
                      <span className="block text-xs">{s.programas?.name ?? ""}</span>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <span
                        className={
                          s.via === "publica"
                            ? "inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                            : "inline-flex rounded-full bg-[#EFF4FF] px-2 py-0.5 text-xs text-primary"
                        }
                      >
                        {s.via === "publica" ? "Pública" : "Interna"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${SOLICITUD_ESTADO_COLORS[s.estado]}`}>
                        {SOLICITUD_ESTADO_LABELS[s.estado]}
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground lg:table-cell">{formatearFecha(s.created_at)}</TableCell>
                    <TableCell className="sticky right-0 bg-card text-right shadow-[inset_10px_0_10px_-10px_rgba(15,23,42,0.15)]">
                      <SolicitudActions
                        s={s}
                        onVer={() => setVer(s)}
                        onConfirmar={() => setConfirmar(s)}
                        onRechazar={() => setRechazar(s)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {ver ? <DetalleSolicitud solicitud={ver} onClose={() => setVer(null)} /> : null}
      {confirmar ? <ConfirmarModal solicitud={confirmar} onClose={() => setConfirmar(null)} /> : null}
      {rechazar ? <RechazarModal solicitud={rechazar} onClose={() => setRechazar(null)} /> : null}
    </>
  )
}