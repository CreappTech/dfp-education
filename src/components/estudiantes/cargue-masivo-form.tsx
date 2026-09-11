"use client"

import { useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, CheckCircle2, Download, FileUp, Loader2, RefreshCcw } from "lucide-react"
import { importarEstudiantesMasivoAction } from "@/app/actions/cargue-masivo"
import type { CargueMasivoResultado } from "@/app/actions/cargue-masivo"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { CARGUE_MASIVO_MAX_FILAS } from "@/lib/cargue-masivo"

const VALORES_PERMITIDOS: { titulo: string; valores: string }[] = [
  { titulo: "Tipo de documento", valores: "CC, TI, CE, PA, RC, OTRO" },
  { titulo: "Sexo", valores: "M, F, O" },
  { titulo: "Estrato", valores: "1 a 6" },
  { titulo: "Sí / No", valores: "Sí, No (asiste_dfp, asiste_otra_iglesia, acudiente_tiene_custodia)" },
  { titulo: "Parentesco", valores: "padre, madre, abuelo, tio, hermano, otro" },
  { titulo: "Fecha de nacimiento", valores: "AAAA-MM-DD (ej.: 2010-03-21)" },
]

function Resultado({ resultado, onReset }: { resultado: CargueMasivoResultado; onReset: () => void }) {
  const router = useRouter()
  const errores = resultado.resultados.filter((r) => !r.ok)

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Cargue procesado
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {resultado.exitos} importados · {resultado.errores} con error · {resultado.total} filas en total
            </p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onReset} className="gap-2">
              <RefreshCcw className="h-4 w-4" /> Cargar otro archivo
            </Button>
            <Button type="button" onClick={() => router.push("/dashboard/estudiantes")}>
              Volver a la bandeja
            </Button>
          </div>
        </div>
      </div>

      {errores.length === 0 ? (
        <div className="p-6 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
          <p className="mt-3 text-sm text-muted-foreground">
            Todos los estudiantes quedaron registrados en estado <strong>Pendiente</strong>.
          </p>
        </div>
      ) : (
        <div className="p-5 sm:p-6">
          <h4 className="text-sm font-semibold text-foreground">
            Filas con errores ({errores.length})
          </h4>
          <p className="mt-1 text-xs text-muted-foreground">
            Revisa las observaciones, corrige en la plantilla y vuelve a cargar solo esas filas.
          </p>
          <div className="mt-4 overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2">Fila</th>
                  <th className="px-3 py-2">Participante</th>
                  <th className="px-3 py-2">Motivo</th>
                </tr>
              </thead>
              <tbody>
                {errores.map((e) => (
                  <tr key={e.fila} className="border-b border-border last:border-0">
                    <td className="px-3 py-2 font-mono text-xs">{e.fila}</td>
                    <td className="px-3 py-2">{e.nombre}</td>
                    <td className="px-3 py-2 text-destructive">{e.error}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Card>
  )
}

export function CargueMasivoForm() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [resultado, setResultado] = useState<CargueMasivoResultado | null>(null)
  const [archivo, setArchivo] = useState<string | null>(null)

  function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file || isPending) return
    setError(null)
    setResultado(null)
    setArchivo(file.name)
    event.target.value = ""

    const reader = new FileReader()
    reader.onload = () => {
      const contenido = String(reader.result ?? "")
      startTransition(async () => {
        try {
          const res = await importarEstudiantesMasivoAction({ contenidoCsv: contenido })
          if (!res.ok) {
            setResultado(null)
            setError(res.error ?? "No se pudo procesar el archivo.")
          } else if (res.resultado) {
            setError(null)
            setResultado(res.resultado)
            router.refresh()
          }
        } catch {
          setResultado(null)
          setError("No se pudo procesar el archivo. Intenta de nuevo.")
        }
      })
    }
    reader.onerror = () => {
      setError("No se pudo leer el archivo seleccionado.")
    }
    reader.readAsText(file)
  }

  function reset() {
    setResultado(null)
    setError(null)
    setArchivo(null)
  }

  if (resultado) {
    return <Resultado resultado={resultado} onReset={reset} />
  }

  return (
    <div className="space-y-5">
      <Card className="p-5 sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <FileUp className="h-4 w-4 text-primary" /> Cómo funciona el cargue masivo
        </h3>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          <li>Descarga la plantilla y diligencias una fila por estudiante.</li>
          <li>
            En las columnas <strong className="text-foreground">sede</strong>,{" "}
            <strong className="text-foreground">programa</strong> y territorio escribe el{" "}
            <em>nombre</em> tal como aparece en el catálogo (no el ID).
          </li>
          <li>
            Los estudiantes importados quedan en estado <strong className="text-foreground">Pendiente</strong> y
            deben confirmarse desde la bandeja de solicitudes.
          </li>
          <li>
            Si eres adulto, los datos del acudiente pueden ir vacíos. Para{" "}
            <strong className="text-foreground">menores</strong> (menos de 18 años) los datos del acudiente son
            obligatorios; si el responsable no es padre/madre, marca{" "}
            <strong className="text-foreground">acudiente_tiene_custodia</strong> = Sí.
          </li>
          <li>Máximo {CARGUE_MASIVO_MAX_FILAS} estudiantes por archivo.</li>
        </ol>

        <div className="mt-4 rounded-lg border border-border bg-muted/40 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Valores permitidos
          </h4>
          <dl className="mt-2 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {VALORES_PERMITIDOS.map((v) => (
              <div key={v.titulo} className="flex gap-2">
                <dt className="shrink-0 text-muted-foreground">{v.titulo}:</dt>
                <dd className="font-medium text-foreground">{v.valores}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-primary">
            No modifiques los encabezados de la plantilla ni borres columnas.
          </p>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center sm:p-10">
          <FileUp className="h-8 w-8 text-muted-foreground" />
          <div>
            <p className="text-sm font-semibold text-foreground">
              {archivo ? `Archivo: ${archivo}` : "Descarga la plantilla y luego sube tu archivo CSV"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Solo se aceptan archivos .csv separados por coma. Puedes ver la fila de ejemplo en la plantilla
              antes de reemplazarla por tus datos.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button asChild variant="outline" className="gap-2">
              <a href="/api/cargue-masivo/plantilla">
                <Download className="h-4 w-4" /> Descargar plantilla
              </a>
            </Button>
            <div>
              <Button
                type="button"
                disabled={isPending}
                onClick={() => fileInputRef.current?.click()}
                className="gap-2"
              >
                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
                {isPending ? "Importando…" : "Seleccionar archivo"}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={handleFile}
                disabled={isPending}
                aria-label="Seleccionar archivo CSV"
              />
            </div>
          </div>

          {error ? (
            <p className="flex items-start gap-2 rounded-md bg-destructive/5 px-3 py-2 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
            </p>
          ) : null}
        </div>
      </Card>
    </div>
  )
}