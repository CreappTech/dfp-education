interface EmptyStateProps {
  message?: string
}

export function EmptyState({ message = "Sin datos para mostrar." }: EmptyStateProps) {
  return (
    <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-border p-6">
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  )
}
