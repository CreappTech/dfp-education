"use client"

import { useState } from "react"
import { CalendarClock } from "lucide-react"
import { cn } from "@/lib/utils"
import { RotacionWizard } from "@/components/grupos/rotacion-wizard"
import { AsignacionManual } from "@/components/grupos/asignacion-manual"
import { CiclosRotacionList } from "@/components/grupos/ciclos-rotacion-list"
import type { AsignacionVigenteRow, CicloRotacionRow } from "@/lib/dal"

export interface GrupoPlaneacion {
  id: string
  nombre: string
  sedeNombre: string
  programaId: string
  programaNombre?: string
}

interface PlaneacionManagerProps {
  tutores: { id: string; name: string }[]
  grupos: GrupoPlaneacion[]
  programas: { id: string; name: string }[]
  asignaciones: AsignacionVigenteRow[]
  ciclos: CicloRotacionRow[]
  programaIdPorDefecto?: string | null
}

const TABS = [
  { value: "asignacion", label: "Asignación de tutores" },
  { value: "rotacion", label: "Rotación" },
] as const

export function PlaneacionManager({
  tutores,
  grupos,
  programas,
  asignaciones,
  ciclos,
  programaIdPorDefecto,
}: PlaneacionManagerProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("asignacion")

  return (
    <div>
      <div className="mb-4 inline-flex items-center gap-1 rounded-lg bg-muted p-0.5" role="tablist" aria-label="Planeación de clases">
        {TABS.map((t) => (
          <button
            key={t.value}
            role="tab"
            aria-selected={tab === t.value}
            onClick={() => setTab(t.value)}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              tab === t.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "asignacion" ? (
        <AsignacionManual grupos={grupos} tutores={tutores} asignaciones={asignaciones} />
      ) : (
        <div className="space-y-6">
          <RotacionWizard
            tutores={tutores}
            grupos={grupos}
            programas={programas}
            programaIdPorDefecto={programaIdPorDefecto}
          />
          {ciclos.length > 0 && (
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Historial de ciclos</span>
            </div>
          )}
          <CiclosRotacionList ciclos={ciclos} />
        </div>
      )}
    </div>
  )
}