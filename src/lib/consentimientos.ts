import type { ConsentimientoTipo } from '@/types/database'

export const CONSENTIMIENTO_VERSION = 'v1'

export interface ConsentimientoTexto {
  tipo: ConsentimientoTipo
  titulo: string
  contenido: string
}

// Textos marcadores v1 — la redacción jurídica final la define el comité
// legal del programa. La versión se guarda por consentimiento firmado
// (version_texto): cambiar estos textos exige una nueva versión (v2, v3…),
// y las solicitudes anteriores conservan la trazabilidad de la versión.
export const CONSENTIMIENTO_TEXTOS: ConsentimientoTexto[] = [
  {
    tipo: 'general',
    titulo: 'Consentimiento general del programa',
    contenido:
      '(Texto v1 – pendiente de redacción jurídica definitiva) Autorizo a la Fundación ' +
      'DFP para que el/la menor o adolescente participe en las actividades del programa ' +
      'de acuerdo con las condiciones informadas por el coordinador de la sede.',
  },
  {
    tipo: 'habeas_data',
    titulo: 'Tratamiento de datos personales (Ley 1581 de 2012)',
    contenido:
      '(Texto v1 – pendiente de redacción jurídica definitiva) Autorizo el tratamiento de ' +
      'los datos personales del participante para fines académicos, de seguimiento y ' +
      'comunicación del programa, conforme a la política de tratamiento de datos vigente.',
  },
]

export function consentimientoTexto(tipo: ConsentimientoTipo): ConsentimientoTexto | undefined {
  return CONSENTIMIENTO_TEXTOS.find((c) => c.tipo === tipo)
}