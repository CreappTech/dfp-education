import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface Column<Row> {
  header: string
  accessor: (row: Row) => string | number
}

interface ChartCardProps<Row> {
  title: string
  description?: string
  children: React.ReactNode
  data: Row[]
  columns: Column<Row>[]
  className?: string
}

/**
 * Wrapper de tarjeta para gráficos con alternativa textual accesible (WCAG 2.1 AA).
 * Incluye un toggle "Ver como tabla" (elemento <details>) que expone los datos
 * subyacentes del gráfico en forma tabular.
 */
export function ChartCard<Row extends object>({
  title,
  description,
  children,
  data,
  columns,
  className,
}: ChartCardProps<Row>) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </CardHeader>
      <CardContent>
        {children}
        <details className="mt-4">
          <summary className="cursor-pointer text-xs font-medium text-primary hover:underline">
            Ver como tabla
          </summary>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-left">
                  {columns.map((c) => (
                    <th key={c.header} className="py-1.5 pr-3 font-medium text-muted-foreground">
                      {c.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row, i) => (
                  <tr key={i} className="border-b border-border/50 last:border-0">
                    {columns.map((c) => {
                      const v = c.accessor(row)
                      return (
                        <td key={c.header} className="py-1.5 pr-3">
                          {v}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </CardContent>
    </Card>
  )
}
