import { createClient } from '@/lib/supabase/server'
import type {
  PoblacionPrograma,
  PoblacionSede,
  PoblacionGeografia,
  EdadSexo,
  Estrato,
  ColegioGrado,
  EquipoRol,
  SedeSinCoordinador,
  ConsentimientosAgregados,
  Duplicado,
  TendenciaTemporal,
  FunnelEstado,
  MotivoRechazo,
  ConsentimientoPorTipo,
} from '@/modules/supervision/dashboard/types'
import type { SupervisionFilters } from '@/modules/supervision/dashboard/query-params'

/**
 * Cliente sin tipado estricto: las vistas v_dashboard_* son agregaciones de solo
 * lectura que no forman parte del schema tipado local (src/types/supabase.ts).
 * El casting a `any` queda confinado a este DAL de solo lectura; el schema
 * tipado (Tables/Views) se usa en el resto del código.
 */
async function dashboardClient() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- views v_dashboard_* no están en src/types/supabase.ts
  return (await createClient()) as any
}

export async function getPoblacionPorPrograma(): Promise<PoblacionPrograma[]> {
  const supabase = await dashboardClient()
  const { data } = await supabase.from('v_dashboard_poblacion_programa').select('*')
  return (data as PoblacionPrograma[]) ?? []
}

export async function getPoblacionPorSede(
  f: SupervisionFilters
): Promise<PoblacionSede[]> {
  const supabase = await dashboardClient()
  let q = supabase.from('v_dashboard_poblacion_sede').select('*')
  if (f.sedeId) q = q.eq('sede_id', f.sedeId)
  const { data } = await q
  return (data as PoblacionSede[]) ?? []
}

export async function getPoblacionGeografia(
  f: SupervisionFilters
): Promise<PoblacionGeografia[]> {
  const supabase = await dashboardClient()
  let q = supabase.from('v_dashboard_poblacion_geografia').select('*')
  if (f.paisId) q = q.eq('pais_id', f.paisId)
  if (f.departamentoId) q = q.eq('departamento_id', f.departamentoId)
  if (f.municipioId) q = q.eq('municipio_id', f.municipioId)
  const { data } = await q
  return (data as PoblacionGeografia[]) ?? []
}

export async function getCaracterizacionEdadSexo(): Promise<EdadSexo[]> {
  const supabase = await dashboardClient()
  const { data } = await supabase.from('v_dashboard_caracterizacion_edad_sexo').select('*')
  return (data as EdadSexo[]) ?? []
}

export async function getCaracterizacionEstrato(): Promise<Estrato[]> {
  const supabase = await dashboardClient()
  const { data } = await supabase.from('v_dashboard_caracterizacion_estrato').select('*')
  return (data as Estrato[]) ?? []
}

export async function getCaracterizacionColegioGrado(): Promise<ColegioGrado[]> {
  const supabase = await dashboardClient()
  const { data } = await supabase
    .from('v_dashboard_caracterizacion_colegio_grado')
    .select('*')
    .limit(10)
  return (data as ColegioGrado[]) ?? []
}

export async function getEquipoRoles(): Promise<EquipoRol[]> {
  const supabase = await dashboardClient()
  const { data } = await supabase.from('v_dashboard_equipo_roles').select('*')
  return (data as EquipoRol[]) ?? []
}

export async function getSedesSinCoordinador(): Promise<SedeSinCoordinador[]> {
  const supabase = await dashboardClient()
  const { data } = await supabase.from('v_dashboard_sedes_sin_coordinador').select('*')
  return (data as SedeSinCoordinador[]) ?? []
}

export async function getConsentimientosAgregados(): Promise<ConsentimientosAgregados> {
  const supabase = await dashboardClient()
  const { data } = await supabase
    .from('v_dashboard_cumplimiento_consentimientos')
    .select('*')
    .maybeSingle()
  return (data as ConsentimientosAgregados) ?? undefined
}

export async function getDuplicados(): Promise<Duplicado[]> {
  const supabase = await dashboardClient()
  const q = supabase
    .from('v_dashboard_duplicados')
    .select('*')
    .order('ocurrencias', { ascending: false })
    .limit(20)
  const { data } = await q
  return (data as Duplicado[]) ?? []
}

export async function getTendenciaTemporal(
  f: SupervisionFilters
): Promise<TendenciaTemporal[]> {
  const supabase = await dashboardClient()
  let q = supabase.from('v_dashboard_tendencia_temporal').select('*').order('dia', { ascending: true })
  if (f.desde) q = q.gte('dia', f.desde)
  if (f.hasta) q = q.lte('dia', f.hasta)
  const { data } = await q
  return (data as TendenciaTemporal[]) ?? []
}

export async function getFunnelEstados(): Promise<FunnelEstado[]> {
  const supabase = await dashboardClient()
  const { data } = await supabase.from('v_dashboard_funnel_estados').select('*')
  return (data as FunnelEstado[]) ?? []
}

export async function getMotivosRechazo(): Promise<MotivoRechazo[]> {
  const supabase = await dashboardClient()
  const { data } = await supabase.from('v_dashboard_motivos_rechazo').select('*')
  return (data as MotivoRechazo[]) ?? []
}

export async function getConsentimientosPorTipo(): Promise<ConsentimientoPorTipo[]> {
  const supabase = await dashboardClient()
  const { data } = await supabase.from('v_dashboard_cumplimiento_por_tipo').select('*')
  return (data as ConsentimientoPorTipo[]) ?? []
}
