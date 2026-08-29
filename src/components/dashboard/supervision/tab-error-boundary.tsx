"use client"

import { Component, type ReactNode } from "react"

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

/**
 * Error boundary de cliente: evita que un fallo en un tab (p. ej. un gráfico)
 * tumbe la cabecera, el navegador de tabs o el resto del dashboard.
 */
export class TabErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch() {
    // Dejamos que el error se reporte a la consola sin romper la UI.
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-destructive-border bg-destructive-bg p-6">
          <p className="text-sm text-destructive">
            No se pudo cargar este tab. Intenta recargar la página.
          </p>
        </div>
      )
    }
    return this.props.children
  }
}
