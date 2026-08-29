export interface PoblacionPrograma {
  programa_id: string
  programa: string
  estudiantes: number
}

export interface PoblacionSede {
  sede_id: string
  sede: string
  estudiantes: number
}

export interface PoblacionGeografia {
  pais_id: string | null
  pais: string | null
  departamento_id: string | null
  departamento: string | null
  municipio_id: string | null
  municipio: string | null
  estudiantes: number
}

export interface EdadSexo {
  bucket_edad: string
  sexo: "M" | "F"
  total: number
}

export interface Estrato {
  estrato: number
  total: number
}

export interface ColegioGrado {
  colegio: string | null
  grado: string | null
  total: number
}

export interface EquipoRol {
  rol: string
  total: number
}

export interface SedeSinCoordinador {
  sede_id: string
  sede: string
}

export interface ConsentimientosAgregados {
  otorgados: number
  total: number
  pct_otorgado: number
}

export interface Duplicado {
  tipo_documento: string
  numero_documento: string
  ocurrencias: number
  pendientes: number
}

export interface TendenciaTemporal {
  dia: string
  solicitudes: number
}

export interface FunnelEstado {
  estado: string
  total: number
}

export interface MotivoRechazo {
  motivo: string
  total: number
}

export interface ConsentimientoPorTipo {
  tipo: string
  total: number
  otorgados: number
  pct_otorgado: number
}
