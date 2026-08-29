"use client"

import { useState } from "react"

export interface SedeCount {
  sede: string
  estudiantes: number
}

export function SedeList({ data }: { data: SedeCount[] }) {
  const [showAll, setShowAll] = useState(false)
  const visible = showAll ? data : data.slice(0, 15)

  const max = Math.max(1, ...data.map((d) => d.estudiantes))

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {visible.map((d) => (
          <div key={d.sede} className="flex items-center gap-3">
            <span className="w-40 shrink-0 truncate text-xs text-muted-foreground" title={d.sede}>
              {d.sede}
            </span>
            <div className="h-5 flex-1 rounded bg-muted">
              <div
                className="h-5 rounded bg-primary"
                style={{ width: `${(d.estudiantes / max) * 100}%` }}
              />
            </div>
            <span className="w-12 shrink-0 text-right text-sm font-medium">{d.estudiantes}</span>
          </div>
        ))}
      </div>
      {data.length > 15 && (
        <button
          type="button"
          onClick={() => setShowAll((s) => !s)}
          className="text-xs font-medium text-primary hover:underline"
        >
          {showAll ? "Ver solo 15 principales" : `Ver todas (${data.length})`}
        </button>
      )}
    </div>
  )
}
