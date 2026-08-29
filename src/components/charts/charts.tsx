"use client"

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  Cell,
} from "recharts"

const PRIMARY = "#1664F2"
const MUTED = "#64748B"

interface BarDatum {
  [key: string]: string | number
}

export function VerticalBarChart({
  data,
  dataKey,
  nameKey,
  color = PRIMARY,
  height = 300,
}: {
  data: BarDatum[]
  dataKey: string
  nameKey: string
  color?: string
  height?: number
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
        <XAxis
          dataKey={nameKey}
          tick={{ fontSize: 12, fill: MUTED }}
          tickLine={false}
          axisLine={{ stroke: "#E2E8F0" }}
        />
        <YAxis tick={{ fontSize: 12, fill: MUTED }} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip cursor={{ fill: "#F1F5F9" }} />
        <Bar dataKey={dataKey} fill={color} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function HorizontalBarChart({
  data,
  dataKey,
  nameKey,
  color = PRIMARY,
  height = 320,
}: {
  data: BarDatum[]
  dataKey: string
  nameKey: string
  color?: string
  height?: number
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
        <XAxis type="number" tick={{ fontSize: 12, fill: MUTED }} tickLine={false} axisLine={false} allowDecimals={false} />
        <YAxis
          type="category"
          dataKey={nameKey}
          width={120}
          tick={{ fontSize: 12, fill: MUTED }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip cursor={{ fill: "#F1F5F9" }} />
        <Bar dataKey={dataKey} fill={color} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function TrendLineChart({
  data,
  dataKey,
  nameKey,
  color = PRIMARY,
  height = 280,
  secondDataKey,
  secondColor = MUTED,
  secondName,
}: {
  data: BarDatum[]
  dataKey: string
  nameKey: string
  color?: string
  height?: number
  secondDataKey?: string
  secondColor?: string
  secondName?: string
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
        <XAxis dataKey={nameKey} tick={{ fontSize: 12, fill: MUTED }} tickLine={false} axisLine={{ stroke: "#E2E8F0" }} />
        <YAxis tick={{ fontSize: 12, fill: MUTED }} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip />
        <Line
          type="monotone"
          dataKey={dataKey}
          stroke={color}
          strokeWidth={2}
          dot={{ r: 3 }}
          activeDot={{ r: 5 }}
        />
        {secondDataKey && (
          <Line
            type="monotone"
            dataKey={secondDataKey}
            stroke={secondColor}
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={{ r: 2 }}
            name={secondName}
          />
        )}
      </LineChart>
    </ResponsiveContainer>
  )
}

export interface PyramidRow {
  bucket: string
  hombres: number
  mujeres: number
}

/** Pirámide poblacional: Hombres (izquierda, valores negativos) vs Mujeres (derecha). */
export function PopulationPyramidChart({
  data,
  height = 320,
}: {
  data: PyramidRow[]
  height?: number
}) {
  const nativeData = data.map((d) => ({
    bucket: d.bucket,
    hombres: -d.hombres,
    mujeres: d.mujeres,
  }))

  const fmt = (v: number) => `${Math.abs(v)}`

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={nativeData} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }} barGap={1}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
        <XAxis
          type="number"
          tickFormatter={fmt}
          tick={{ fontSize: 11, fill: MUTED }}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
        />
        <YAxis type="category" dataKey="bucket" width={60} tick={{ fontSize: 12, fill: MUTED }} tickLine={false} axisLine={false} />
        <Tooltip formatter={(value) => `${Math.abs(Number(value))}`} cursor={{ fill: "#F1F5F9" }} />
        <Bar dataKey="hombres" name="Hombres" radius={[4, 0, 0, 4]}>
          {nativeData.map((_, i) => (
            <Cell key={i} fill="#1664F2" />
          ))}
        </Bar>
        <Bar dataKey="mujeres" name="Mujeres" radius={[0, 4, 4, 0]}>
          {nativeData.map((_, i) => (
            <Cell key={i} fill="#C9A227" />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
