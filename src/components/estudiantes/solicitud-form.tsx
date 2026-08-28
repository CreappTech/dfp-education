"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react"
import { registrarSolicitudInternaAction } from "@/app/actions/solicitudes"
import type { SedeFormOptions } from "@/lib/dal/catalogos"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Card } from "@/components/ui/card"
import {
  CONSENTIMIENTO_TEXTOS,
  CONSENTIMIENTO_VERSION,
} from "@/lib/consentimientos"
import { PARENTESCO_OPTIONS, SEXO_OPTIONS, TIPO_DOCUMENTO_OPTIONS } from "@/types/database"

export interface CampoSelect {
  id: string
  name: string
}

interface SolicitudFormProps {
  mode: "interna" | "publica"
  sedes: CampoSelect[]
  programas: CampoSelect[]
  territorio: SedeFormOptions
  consentimientoVersion?: string
  defaultSedeId?: string | null
  titulo?: string
  subtitle?: string
}

const hoy = new Date().toISOString().split("T")[0]

function esMenor(fecha: string): boolean {
  if (!fecha) return false
  const nacimiento = new Date(`${fecha}T12:00:00`)
  if (Number.isNaN(nacimiento.getTime())) return false
  const fechaMin = new Date()
  fechaMin.setHours(0, 0, 0, 0)
  fechaMin.setFullYear(fechaMin.getFullYear() - 18)
  return nacimiento > fechaMin
}

function Message({ text, ok }: { text?: string; ok: boolean }) {
  if (!text && ok) return null
  return (
    <p className={ok ? "text-sm text-emerald-600" : "text-sm text-destructive"}>
      {text}
    </p>
  )
}

export function SolicitudForm({
  mode,
  sedes,
  programas,
  territorio,
  consentimientoVersion,
  defaultSedeId,
  titulo,
  subtitle,
}: SolicitudFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  // Datos personales
  const [sedeId, setSedeId] = useState(defaultSedeId ?? "")
  const [programaId, setProgramaId] = useState("")
  const [nombres, setNombres] = useState("")
  const [apellidos, setApellidos] = useState("")
  const [tipoDocumento, setTipoDocumento] = useState("CC")
  const [numeroDocumento, setNumeroDocumento] = useState("")
  const [fechaNacimiento, setFechaNacimiento] = useState("")
  const [telefono, setTelefono] = useState("")
  const [correo, setCorreo] = useState("")
  const [sexo, setSexo] = useState("")
  const [direccion, setDireccion] = useState("")

  // Procedencia
  const [paisId, setPaisId] = useState("")
  const [departamentoId, setDepartamentoId] = useState("")
  const [municipioId, setMunicipioId] = useState("")
  const [barrioId, setBarrioId] = useState("")
  const [estrato, setEstrato] = useState("")
  const [colegio, setColegio] = useState("")
  const [grado, setGrado] = useState("")

  // Vinculación
  const [canalCaptacion, setCanalCaptacion] = useState("")
  const [asisteDfp, setAsisteDfp] = useState("")
  const [asisteOtraIglesia, setAsisteOtraIglesia] = useState("")
  const [otraIglesiaNombre, setOtraIglesiaNombre] = useState("")

  // Acudiente (obligatorio si menor)
  const [acudienteNombre, setAcudienteNombre] = useState("")
  const [acudienteParentesco, setAcudienteParentesco] = useState("")
  const [acudienteTipoDocumento, setAcudienteTipoDocumento] = useState("CC")
  const [acudienteNumeroDocumento, setAcudienteNumeroDocumento] = useState("")
  const [acudienteTelefono, setAcudienteTelefono] = useState("")
  const [acudienteCorreo, setAcudienteCorreo] = useState("")
  const [acudienteCustodia, setAcudienteCustodia] = useState(false)

  // Consentimientos + honeypot (vía pública)
  const [consentGeneral, setConsentGeneral] = useState(false)
  const [consentHabeas, setConsentHabeas] = useState(false)
  const [honeypot, setHoneypot] = useState("")

  const [result, setResult] = useState<{ ok: boolean; error?: string; id?: string }>({ ok: true })
  const [success, setSuccess] = useState(false)

  const menor = esMenor(fechaNacimiento)
  const custodiaRequerida =
    menor &&
    acudienteParentesco !== "padre" &&
    acudienteParentesco !== "madre"

  const departamentos = territorio.departamentos.filter((d) => d.country_id === paisId)
  const municipios = territorio.municipios.filter((m) => m.departamento_id === departamentoId)
  const barrios = territorio.barrios.filter((b) => b.municipio_id === municipioId)

  function reset() {
    setPaisId("")
    setDepartamentoId("")
    setMunicipioId("")
    setBarrioId("")
    setNombres("")
    setApellidos("")
    setTipoDocumento("CC")
    setNumeroDocumento("")
    setFechaNacimiento("")
    setTelefono("")
    setCorreo("")
    setSexo("")
    setDireccion("")
    setEstrato("")
    setColegio("")
    setGrado("")
    setCanalCaptacion("")
    setAsisteDfp("")
    setAsisteOtraIglesia("")
    setOtraIglesiaNombre("")
    setAcudienteNombre("")
    setAcudienteParentesco("")
    setAcudienteTipoDocumento("CC")
    setAcudienteNumeroDocumento("")
    setAcudienteTelefono("")
    setAcudienteCorreo("")
    setAcudienteCustodia(false)
    setConsentGeneral(false)
    setConsentHabeas(false)
    setSuccess(false)
    setResult({ ok: true })
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (mode === "publica" && honeypot) return // bot-trap: campos ocultos llenos

    const payload: Record<string, unknown> = {
      sede_id: sedeId,
      programa_id: programaId,
      nombres,
      apellidos,
      tipo_documento: tipoDocumento,
      numero_documento: numeroDocumento,
      fecha_nacimiento: fechaNacimiento,
      telefono: telefono || null,
      correo: correo || null,
      direccion: direccion || null,
      pais_id: paisId || null,
      departamento_id: departamentoId || null,
      municipio_id: municipioId || null,
      barrio_id: barrioId || null,
      sexo: sexo || null,
      estrato: estrato ? Number(estrato) : null,
      colegio: colegio || null,
      grado: grado || null,
      canal_captacion: canalCaptacion || null,
      asiste_dfp: asisteDfp === "si",
      asiste_otra_iglesia: asisteOtraIglesia === "si",
      otra_iglesia_nombre: otraIglesiaNombre || null,
      acudiente_nombre: acudienteNombre || null,
      acudiente_parentesco: acudienteParentesco || null,
      acudiente_tipo_documento: acudienteTipoDocumento || null,
      acudiente_numero_documento: acudienteNumeroDocumento || null,
      acudiente_telefono: acudienteTelefono || null,
      acudiente_correo: acudienteCorreo || null,
      acudiente_tiene_documento_custodia: acudienteCustodia,
      consentimientos: [
        { tipo: "general", otorgado: consentGeneral },
        { tipo: "habeas_data", otorgado: consentHabeas },
      ],
    }

    startTransition(async () => {
      if (mode === "interna") {
        const res = await registrarSolicitudInternaAction(payload)
        setResult({ ok: res.ok, error: res.error, id: res.id })
        if (res.ok) {
          setSuccess(true)
          router.refresh()
        }
      } else {
        try {
          const res = await fetch("/api/registro", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...payload, honeypot }),
          })
          const data = (await res.json()) as { ok: boolean; error?: string; id?: string }
          setResult({ ok: data.ok, error: data.error, id: data.id })
          if (data.ok) setSuccess(true)
        } catch {
          setResult({ ok: false, error: "Error de conexión. Intenta de nuevo." })
        }
      }
    })
  }

  if (success) {
    return (
      <Card className="p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h3 className="mt-4 text-lg font-semibold text-foreground">
          {mode === "publica"
            ? "¡Solicitud enviada correctamente!"
            : "Solicitud registrada correctamente"}
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Quedó en estado <strong>Pendiente</strong> a la espera de confirmación
          del coordinador{result.id ? (
            <> · Referencia: <span className="font-mono text-xs">{result.id.slice(0, 8)}…</span></>
          ) : null}.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          {mode === "publica" ? (
            <Button type="button" variant="outline" onClick={reset}>
              Registrar otro participante
            </Button>
          ) : (
            <Button type="button" onClick={() => router.push("/dashboard/estudiantes")}>
              Volver a la bandeja
            </Button>
          )}
        </div>
      </Card>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-8">
      <div>
        {titulo ? (
          <h2 className="text-lg font-semibold text-foreground">{titulo}</h2>
        ) : null}
        {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>

      {result.error ? (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{result.error}</span>
        </div>
      ) : null}

      {/* Honeypot anti-bots (visible solo a bots) */}
      {mode === "publica" ? (
        <div className="hidden" aria-hidden="true">
          <Label htmlFor="web">No llenar este campo</Label>
          <Input id="web" name="web" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} tabIndex={-1} autoComplete="off" />
        </div>
      ) : null}

      {/* Destino del programa */}
      <Card className="p-5">
        <h3 className="mb-4 text-sm font-semibold text-foreground">Programa y sede</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="sede">Sede</Label>
            <Select id="sede" className="mt-1" value={sedeId} onChange={(e) => setSedeId(e.target.value)} required>
              <option value="">Selecciona una sede…</option>
              {sedes.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="programa">Programa</Label>
            <Select id="programa" className="mt-1" value={programaId} onChange={(e) => setProgramaId(e.target.value)} required>
              <option value="">Selecciona un programa…</option>
              {programas.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {/* Datos personales */}
      <Card className="p-5">
        <h3 className="mb-4 text-sm font-semibold text-foreground">Datos del participante</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="nombres">Nombres</Label>
            <Input id="nombres" className="mt-1" value={nombres} onChange={(e) => setNombres(e.target.value)} required autoComplete="off" />
          </div>
          <div>
            <Label htmlFor="apellidos">Apellidos</Label>
            <Input id="apellidos" className="mt-1" value={apellidos} onChange={(e) => setApellidos(e.target.value)} required autoComplete="off" />
          </div>
          <div>
            <Label htmlFor="tipo-doc">Tipo de documento</Label>
            <Select id="tipo-doc" className="mt-1" value={tipoDocumento} onChange={(e) => setTipoDocumento(e.target.value)}>
              {TIPO_DOCUMENTO_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="num-doc">Número de documento</Label>
            <Input id="num-doc" className="mt-1" value={numeroDocumento} onChange={(e) => setNumeroDocumento(e.target.value)} required autoComplete="off" />
          </div>
          <div>
            <Label htmlFor="fecha-nac">Fecha de nacimiento</Label>
            <Input id="fecha-nac" type="date" className="mt-1" min="1900-01-01" max={hoy} value={fechaNacimiento} onChange={(e) => setFechaNacimiento(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="sexo">Sexo</Label>
            <Select id="sexo" className="mt-1" value={sexo} onChange={(e) => setSexo(e.target.value)}>
              <option value="">Selecciona…</option>
              {SEXO_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="telefono">Teléfono / celular</Label>
            <Input id="telefono" className="mt-1" value={telefono} onChange={(e) => setTelefono(e.target.value)} autoComplete="off" />
          </div>
          <div>
            <Label htmlFor="correo">Correo electrónico</Label>
            <Input id="correo" type="email" className="mt-1" value={correo} onChange={(e) => setCorreo(e.target.value)} autoComplete="off" />
          </div>
        </div>

        {menor ? (
          <p className="mt-4 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
            El participante es <strong>menor de edad</strong>. Los datos del acudiente son obligatorios.
          </p>
        ) : null}
      </Card>

      {/* Procedencia */}
      <Card className="p-5">
        <h3 className="mb-4 text-sm font-semibold text-foreground">Residencia</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="pais">País</Label>
            <Select id="pais" className="mt-1" value={paisId} onChange={(e) => { setPaisId(e.target.value); setDepartamentoId(""); setMunicipioId(""); setBarrioId("") }}>
              <option value="">Selecciona…</option>
              {territorio.paises.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="departamento">Departamento</Label>
            <Select id="departamento" className="mt-1" value={departamentoId} onChange={(e) => { setDepartamentoId(e.target.value); setMunicipioId(""); setBarrioId("") }} disabled={!paisId}>
              <option value="">Selecciona…</option>
              {departamentos.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="municipio">Ciudad / Municipio</Label>
            <Select id="municipio" className="mt-1" value={municipioId} onChange={(e) => { setMunicipioId(e.target.value); setBarrioId("") }} disabled={!departamentoId}>
              <option value="">Selecciona…</option>
              {municipios.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="barrio">Barrio</Label>
            <Select id="barrio" className="mt-1" value={barrioId} onChange={(e) => setBarrioId(e.target.value)} disabled={!municipioId}>
              <option value="">Selecciona…</option>
              {barrios.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="direccion">Dirección</Label>
            <Input id="direccion" className="mt-1" value={direccion} onChange={(e) => setDireccion(e.target.value)} autoComplete="off" />
          </div>
          <div>
            <Label htmlFor="estrato">Estrato</Label>
            <Select id="estrato" className="mt-1" value={estrato} onChange={(e) => setEstrato(e.target.value)}>
              <option value="">Selecciona…</option>
              {["1","2","3","4","5","6"].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="colegio">Institución educativa</Label>
            <Input id="colegio" className="mt-1" value={colegio} onChange={(e) => setColegio(e.target.value)} autoComplete="off" />
          </div>
          <div>
            <Label htmlFor="grado">Grado / Nivel</Label>
            <Input id="grado" className="mt-1" value={grado} onChange={(e) => setGrado(e.target.value)} autoComplete="off" />
          </div>
        </div>
      </Card>

      {/* Vinculación */}
      <Card className="p-5">
        <h3 className="mb-4 text-sm font-semibold text-foreground">Vinculación</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="asiste-dfp">¿Asiste ya al programa DFP?</Label>
            <Select id="asiste-dfp" className="mt-1" value={asisteDfp} onChange={(e) => setAsisteDfp(e.target.value)}>
              <option value="">Selecciona…</option>
              <option value="si">Sí</option>
              <option value="no">No</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="asiste-iglesia">¿Asiste a otra iglesia?</Label>
            <Select id="asiste-iglesia" className="mt-1" value={asisteOtraIglesia} onChange={(e) => setAsisteOtraIglesia(e.target.value)}>
              <option value="">Selecciona…</option>
              <option value="si">Sí</option>
              <option value="no">No</option>
            </Select>
          </div>
          {asisteOtraIglesia === "si" ? (
            <div>
              <Label htmlFor="otra-iglesia">Nombre de la otra iglesia</Label>
              <Input id="otra-iglesia" className="mt-1" value={otraIglesiaNombre} onChange={(e) => setOtraIglesiaNombre(e.target.value)} autoComplete="off" />
            </div>
          ) : null}
          <div>
            <Label htmlFor="canal">¿Cómo te enteraste del programa?</Label>
            <Input id="canal" className="mt-1" value={canalCaptacion} onChange={(e) => setCanalCaptacion(e.target.value)} autoComplete="off" />
          </div>
        </div>
      </Card>

      {/* Acudiente */}
      <Card className="p-5">
        <h3 className="mb-4 text-sm font-semibold text-foreground">Acudiente / Responsable</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="acu-nombre">Nombre completo</Label>
            <Input id="acu-nombre" className="mt-1" value={acudienteNombre} onChange={(e) => setAcudienteNombre(e.target.value)} required={menor} autoComplete="off" />
          </div>
          <div>
            <Label htmlFor="acu-parentesco">Parentesco</Label>
            <Select id="acu-parentesco" className="mt-1" value={acudienteParentesco} onChange={(e) => { setAcudienteParentesco(e.target.value); setAcudienteCustodia(false) }} required={menor}>
              <option value="">Selecciona…</option>
              {PARENTESCO_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="acu-tipo-doc">Tipo de documento</Label>
            <Select id="acu-tipo-doc" className="mt-1" value={acudienteTipoDocumento} onChange={(e) => setAcudienteTipoDocumento(e.target.value)}>
              {TIPO_DOCUMENTO_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="acu-num-doc">Número de documento</Label>
            <Input id="acu-num-doc" className="mt-1" value={acudienteNumeroDocumento} onChange={(e) => setAcudienteNumeroDocumento(e.target.value)} required={menor} autoComplete="off" />
          </div>
          <div>
            <Label htmlFor="acu-telefono">Teléfono / celular</Label>
            <Input id="acu-telefono" className="mt-1" value={acudienteTelefono} onChange={(e) => setAcudienteTelefono(e.target.value)} autoComplete="off" />
          </div>
          <div>
            <Label htmlFor="acu-correo">Correo electrónico</Label>
            <Input id="acu-correo" type="email" className="mt-1" value={acudienteCorreo} onChange={(e) => setAcudienteCorreo(e.target.value)} autoComplete="off" />
          </div>
        </div>
        {custodiaRequerida ? (
          <label className="mt-4 flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <input
              type="checkbox"
              checked={acudienteCustodia}
              onChange={(e) => setAcudienteCustodia(e.target.checked)}
              className="mt-0.5 h-4 w-4"
              required
            />
            <span>
              Declaro que soy responsable legal del participante y cuento con el{" "}
              <strong>documento de custodia</strong> que lo respalda.
            </span>
          </label>
        ) : null}
      </Card>

      {/* Consentimientos */}
      <Card className="p-5">
        <h3 className="mb-1 text-sm font-semibold text-foreground">Consentimientos</h3>
        <p className="mb-4 text-xs text-muted-foreground">
          Versión {consentimientoVersion ?? CONSENTIMIENTO_VERSION} · ambos deben aceptarse para continuar.
        </p>
        <div className="space-y-3">
          {CONSENTIMIENTO_TEXTOS.map((c) => {
            const checked = c.tipo === "general" ? consentGeneral : consentHabeas
            const setChecked = c.tipo === "general" ? setConsentGeneral : setConsentHabeas
            return (
              <label key={c.tipo} className="flex items-start gap-3 rounded-lg border border-border p-4">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => setChecked(e.target.checked)}
                  className="mt-1 h-4 w-4"
                  required
                />
                <span>
                  <strong className="text-sm text-foreground">{c.titulo}</strong>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{c.contenido}</span>
                </span>
              </label>
            )
          })}
        </div>
      </Card>

      <div className="flex items-center justify-end gap-3 border-t border-border pt-5">
        <Message
          text={result.error}
          ok={result.ok && !result.error}
        />
        <Button type="submit" disabled={isPending} className="gap-2">
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {isPending ? "Enviando…" : mode === "publica" ? "Enviar solicitud" : "Registrar solicitud"}
        </Button>
      </div>
    </form>
  )
}