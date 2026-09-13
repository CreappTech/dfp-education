import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { CicloRotacionRow } from "@/lib/dal"

function fecha(iso: string): string {
  const d = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" })
}

export function CiclosRotacionList({ ciclos }: { ciclos: CicloRotacionRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Ciclos de rotación</CardTitle>
      </CardHeader>
      <CardContent>
        {ciclos.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Aún no hay ciclos de rotación en tu alcance. Configura uno en la pestaña Rotación.
          </p>
        ) : (
          <div className="space-y-3">
            {ciclos.map((c) => (
              <div key={c.id} className="rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span className="font-medium text-foreground">Ciclo · {c.duracion_semanas} sem</span>
                  <span className="text-muted-foreground">Inicio {fecha(c.fecha_inicio_ciclo)}</span>
                  {c.programaNombre && <span className="text-muted-foreground">· {c.programaNombre}</span>}
                  <span
                    className={
                      "inline-flex rounded-full px-2 py-0.5 text-xs font-medium " +
                      (c.estado === "activo" ? "bg-emerald-100 text-emerald-800" : "bg-muted text-muted-foreground")
                    }
                  >
                    {c.estado === "activo" ? "Activo" : "Cerrado"}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {c.tutores.map((t) => (
                    <span key={t.tutorId} className="rounded-full bg-muted px-2 py-0.5 text-xs">
                      #{t.orden} · {t.tutorNombre}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}