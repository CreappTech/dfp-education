import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from './profile'
import { getProgramasCatalogo, getRequestMeta } from './catalogos'
import { hoyColombia } from '@/lib/hoy'
import type { CampoSelect } from './solicitudes'
import type {
  AsistenciaEstado,
  CicloEstado,
  CicloRotacion,
  GrupoAlumno,
  GrupoEstado,
  GrupoTutorAsignacion,
  GrupoTutorMotivo,
  PropuestaRotacion,
  ReemplazoTutor,
  SesionClase,
  TipoReemplazo,
} from '@/types/database'

// --- utilidades -------------------------------------------------------------

/** Fecha "hoy" en hora de Colombia (UTC-5) en formato YYYY-MM-DD. */
export function hoyISO(): string {
  return hoyColombia()
}

async function logAudit(
  action: string,
  entity: string,
  entityId?: string | null,
  meta?: Awaited<ReturnType<typeof getRequestMeta>>,
) {
  try {
    const supabase = await createClient()
    await supabase.rpc('log_audit', {
      p_action: action,
      p_entity: entity,
      p_entity_id: entityId ?? undefined,
      p_ip: meta?.ip ?? undefined,
      p_user_agent: meta?.userAgent ?? undefined,
    })
  } catch {
    // Best effort: el logging nunca rompe una mutación
  }
}

/** Resuelve nombres de perfiles en alcance vía RPC security definer. */
export async function resolveNombres(ids: string[]): Promise<Record<string, string>> {
  const uids = [...new Set(ids.filter(Boolean))]
  if (uids.length === 0) return {}
  const supabase = await createClient()
  const { data } = await supabase.rpc('nombres_de_perfiles', { p_user_ids: uids })
  const map: Record<string, string> = {}
  for (const row of (data as unknown as { perfil_id: string; full_name: string }[]) ?? []) {
    map[row.perfil_id] = row.full_name
  }
  return map
}

// --- tipos de salida --------------------------------------------------------

export interface GrupoBandejaRow {
  id: string
  nombre: string
  estado: GrupoEstado
  sedeId: string
  sedeNombre: string
  programaId: string
  programaNombre: string
  cupo: number | null
  alumnosActivos: number
  tutorActualId: string | null
  tutorActualNombre: string | null
}

export interface GrupoDetalle {
  grupo: {
    id: string
    nombre: string
    estado: GrupoEstado
    sedeId: string
    sedeNombre: string
    programaId: string
    programaNombre: string
    cupo: number | null
  }
  alumnos: GrupoAlumnoRow[]
  alumnosDisponibles: { id: string; nombres: string; apellidos: string }[]
  asignaciones: GrupoAsignacionRow[]
  reemplazos: GrupoReemplazoRow[]
  ciclos: CicloRotacionRow[]
}

export interface GrupoAlumnoRow {
  id: string
  alumnoId: string
  nombres: string
  apellidos: string
  fechaIngreso: string
  fechaSalida: string | null
}

export interface GrupoAsignacionRow {
  id: string
  tutorId: string
  tutorNombre: string
  fechaInicio: string
  fechaFin: string | null
  motivo: GrupoTutorMotivo
}

export interface GrupoReemplazoRow {
  id: string
  fecha: string
  tutorTitularId: string
  tutorTitularNombre: string
  tutorSuplenteId: string
  tutorSuplenteNombre: string
  motivo: TipoReemplazo
}

export interface CicloRotacionRow extends CicloRotacion {
  tutores: { tutorId: string; tutorNombre: string; orden: number }[]
  programaNombre?: string
}

export interface GrupoOption {
  id: string
  nombre: string
  sedeNombre: string
  programaId: string
  programaNombre?: string
}

export interface AsignacionVigenteRow {
  id: string
  grupoId: string
  grupoNombre: string
  sedeNombre: string
  programaId: string
  programaNombre: string
  tutorId: string
  tutorNombre: string
  fechaInicio: string
}

export interface MiGrupoRow {
  grupoId: string
  nombre: string
  sedeNombre: string
  programaNombre: string
  tipo: 'asignado' | 'reemplazo'
  fechaInicio: string
}

export interface SesionAsistenciaData {
  sesion: SesionClase
  grupoNombre: string
  alumnos: { alumnoId: string; nombres: string; apellidos: string }[]
  asistencias: Record<string, { estado: AsistenciaEstado; observacion?: string | null }>
}

// --- lectura: catálogos del módulo ------------------------------------------

export async function getGruposFormData(): Promise<{
  sedes: CampoSelect[]
  programas: CampoSelect[]
  canGestionar: boolean
  canGenerarRotacion: boolean
}> {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { data: sedesIds } = await supabase.rpc('sedes_de_mi_programa')
  let sedes: CampoSelect[] = []
  if (sedesIds && sedesIds.length) {
    const { data } = await supabase
      .from('sedes')
      .select('id, name')
      .in('id', sedesIds as unknown as string[])
      .eq('is_active', true)
      .order('name')
    sedes = (data as unknown as CampoSelect[]) ?? []
  }

  const catalogo = await getProgramasCatalogo()
  const programas: CampoSelect[] = (user?.programaId
    ? catalogo.filter((p) => p.id === user.programaId)
    : catalogo
  ).map((p) => ({ id: p.id, name: p.name }))

  return {
    sedes,
    programas,
    canGestionar:
      user?.role === 'SUPER_ADMIN' ||
      user?.role === 'COORDINADOR_GENERAL' ||
      user?.role === 'COORDINADOR_PROGRAMA',
    canGenerarRotacion:
      user?.role === 'SUPER_ADMIN' ||
      user?.role === 'COORDINADOR_GENERAL' ||
      user?.role === 'COORDINADOR_PROGRAMA',
  }
}

export async function getTutoresDisponibles(): Promise<CampoSelect[]> {
  const supabase = await createClient()
  const { data } = await supabase.rpc('tutores_disponibles')
  return ((data as unknown as { tutor_id: string; full_name: string }[]) ?? []).map((r) => ({
    id: r.tutor_id,
    name: r.full_name,
  }))
}

// --- lectura: planeación (asignación manual + ciclos) ------------------------

/** Asignaciones manuales (motivo='otro') vigentes: fecha_fin nula. */
export async function getAsignacionesVigentes(): Promise<AsignacionVigenteRow[]> {
  const supabase = await createClient()

  const { data } = await supabase
    .from('grupo_tutor_asignaciones')
    .select(
      'id, tutor_id, fecha_inicio, grupos(programa_id, nombre, sede_id, sedes(name), programas(name))',
    )
    .eq('motivo', 'otro')
    .is('fecha_fin', null)
    .order('fecha_inicio', { ascending: true })

  const rows = (data as unknown as Array<Record<string, unknown>>) ?? []
  if (rows.length === 0) return []

  const nombres = await resolveNombres(rows.map((r) => r.tutor_id as string))

  return rows.map((r) => {
    const g = (r.grupos as Record<string, unknown> | null) ?? {}
    const sede = (g.sedes as { name: string } | null) ?? null
    const programa = (g.programas as { name: string } | null) ?? null
    return {
      id: r.id as string,
      grupoId: g.id as string,
      grupoNombre: (g.nombre as string) ?? '—',
      sedeNombre: sede?.name ?? '—',
      programaId: (g.programa_id as string) ?? '',
      programaNombre: programa?.name ?? '—',
      tutorId: r.tutor_id as string,
      tutorNombre: nombres[r.tutor_id as string] ?? '—',
      fechaInicio: r.fecha_inicio as string,
    }
  })
}

/** Ciclos de rotación visibles en el alcance del usuario. */
export async function getCiclosRotacionMiPrograma(): Promise<CicloRotacionRow[]> {
  const supabase = await createClient()

  const { data: ciclosRes } = await supabase
    .from('ciclos_rotacion')
    .select('*, programas(name)')
    .order('created_at', { ascending: false })
  const ciclosRaw = (ciclosRes as unknown as Array<Record<string, unknown>>) ?? []
  if (ciclosRaw.length === 0) return []

  const cicloIds = ciclosRaw.map((c) => c.id as string)
  const { data: tutoresRes } = await supabase
    .from('ciclo_rotacion_tutores')
    .select('ciclo_id, tutor_id, orden')
    .in('ciclo_id', cicloIds)
    .order('orden', { ascending: true })
  const tutoresRaw = (tutoresRes as unknown as { ciclo_id: string; tutor_id: string; orden: number }[]) ?? []
  const tutoresNombres = await resolveNombres(tutoresRaw.map((t) => t.tutor_id))

  return ciclosRaw.map((c) => {
    const programa = (c.programas as { name: string } | null) ?? null
    return {
      id: c.id as string,
      programa_id: c.programa_id as string,
      duracion_semanas: c.duracion_semanas as number,
      fecha_inicio_ciclo: c.fecha_inicio_ciclo as string,
      estado: c.estado as CicloEstado,
      creado_por: c.creado_por as string,
      created_at: c.created_at as string,
      programaNombre: programa?.name,
      tutores: tutoresRaw
        .filter((t) => t.ciclo_id === c.id)
        .map((t) => ({ tutorId: t.tutor_id, tutorNombre: tutoresNombres[t.tutor_id] ?? '—', orden: t.orden })),
    }
  })
}

// --- lectura: listados -------------------------------------------------------

export async function getGruposList(): Promise<GrupoBandejaRow[]> {
  const supabase = await createClient()

  const { data } = await supabase
    .from('grupos')
    .select('*, sedes(name), programas(name)')
    .order('created_at', { ascending: false })

  const rows = (data as unknown as Array<Record<string, unknown>>) ?? []
  if (rows.length === 0) return []

  const grupoIds = rows.map((r) => r.id as string)
  const hoy = hoyISO()

  const [gaRes, gtaRes] = await Promise.all([
    supabase
      .from('grupo_alumnos')
      .select('grupo_id')
      .in('grupo_id', grupoIds)
      .is('fecha_salida', null),
    supabase
      .from('grupo_tutor_asignaciones')
      .select('grupo_id, tutor_id')
      .in('grupo_id', grupoIds)
      .lte('fecha_inicio', hoy)
      .or(`fecha_fin.is.null,fecha_fin.gte.${hoy}`),
  ])

  const countByGrupo = new Map<string, number>()
  for (const r of (gaRes.data as unknown as { grupo_id: string }[]) ?? []) {
    countByGrupo.set(r.grupo_id, (countByGrupo.get(r.grupo_id) ?? 0) + 1)
  }

  const tutorActualByGrupo = new Map<string, string>()
  for (const r of (gtaRes.data as unknown as { grupo_id: string; tutor_id: string }[]) ?? []) {
    tutorActualByGrupo.set(r.grupo_id, r.tutor_id)
  }

  const nombres = await resolveNombres([...tutorActualByGrupo.values()])

  return rows.map((r) => {
    const tutorId = tutorActualByGrupo.get(r.id as string) ?? null
    const sede = (r.sedes as { name: string } | null) ?? null
    const programa = (r.programas as { name: string } | null) ?? null
    return {
      id: r.id as string,
      nombre: r.nombre as string,
      estado: r.estado as GrupoEstado,
      sedeId: r.sede_id as string,
      sedeNombre: sede?.name ?? '—',
      programaId: r.programa_id as string,
      programaNombre: programa?.name ?? '—',
      cupo: (r.cupo as number | null) ?? null,
      alumnosActivos: countByGrupo.get(r.id as string) ?? 0,
      tutorActualId: tutorId,
      tutorActualNombre: tutorId ? (nombres[tutorId] ?? '') : null,
    }
  })
}

export async function getGruposActivos(): Promise<GrupoOption[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('grupos')
    .select('id, nombre, sede_id, programa_id, sedes(name), programas(name)')
    .eq('estado', 'activo')
    .order('created_at', { ascending: true })
  return ((data as unknown as Array<Record<string, unknown>>) ?? []).map((r) => ({
    id: r.id as string,
    nombre: r.nombre as string,
    sedeNombre: ((r.sedes as { name: string } | null)?.name ?? '—') as string,
    programaId: r.programa_id as string,
    programaNombre: ((r.programas as { name: string } | null)?.name ?? undefined) as string | undefined,
  }))
}

export async function getGruposDeMiPrograma(): Promise<GrupoOption[]> {
  const user = await getCurrentUser()
  const supabase = await createClient()
  let query = supabase
    .from('grupos')
    .select('id, nombre, sede_id, programa_id, sedes(name), programas(name)')
    .eq('estado', 'activo')
  if (user?.programaId) query = query.eq('programa_id', user.programaId)
  const { data } = await query.order('created_at', { ascending: true })
  return ((data as unknown as Array<Record<string, unknown>>) ?? []).map((r) => ({
    id: r.id as string,
    nombre: r.nombre as string,
    sedeNombre: ((r.sedes as { name: string } | null)?.name ?? '—') as string,
    programaId: r.programa_id as string,
    programaNombre: ((r.programas as { name: string } | null)?.name ?? undefined) as string | undefined,
  }))
}

// --- lectura: detalle --------------------------------------------------------

export async function getGrupoDetalle(grupoId: string): Promise<GrupoDetalle | null> {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { data: grupoRes } = await supabase
    .from('grupos')
    .select('*, sedes(name), programas(name)')
    .eq('id', grupoId)
    .maybeSingle()

  if (!grupoRes) return null
  const grupo = grupoRes as unknown as Record<string, unknown>
  const sede = (grupo.sedes as { name: string } | null) ?? null
  const programa = (grupo.programas as { name: string } | null) ?? null

  // alumnos del grupo
  const { data: gaRes } = await supabase
    .from('grupo_alumnos')
    .select('id, alumno_id, fecha_ingreso, fecha_salida')
    .eq('grupo_id', grupoId)
  const gaRaw = (gaRes as unknown as GrupoAlumno[]) ?? []
  const alumnoIds = gaRaw.map((a) => a.alumno_id)

  const alumnosById = new Map<string, { nombres: string; apellidos: string }>()
  if (alumnoIds.length) {
    const { data: alumnosRes } = await supabase
      .from('alumnos')
      .select('id, nombres, apellidos')
      .in('id', alumnoIds)
    for (const a of (alumnosRes as unknown as { id: string; nombres: string; apellidos: string }[]) ?? []) {
      alumnosById.set(a.id, { nombres: a.nombres, apellidos: a.apellidos })
    }
  }

  const alumnos = gaRaw.map((a) => ({
    id: a.id,
    alumnoId: a.alumno_id,
    nombres: alumnosById.get(a.alumno_id)?.nombres ?? '—',
    apellidos: alumnosById.get(a.alumno_id)?.apellidos ?? '',
    fechaIngreso: a.fecha_ingreso,
    fechaSalida: a.fecha_salida,
  }))

  // alumnos disponibles (en el alcance del programa sin membresía activa)
  let alumnosDisponibles: { id: string; nombres: string; apellidos: string }[] = []
  const { data: scopeSedes } = await supabase.rpc('sedes_de_mi_programa')
  if (scopeSedes && scopeSedes.length) {
    let aq = supabase
      .from('alumnos')
      .select('id, nombres, apellidos')
      .in('sede_id', scopeSedes as unknown as string[])
    if (user?.programaId) aq = aq.eq('programa_id', user.programaId)
    const { data: scopeAlumnos } = await aq.order('apellidos')
    const scopeIds = new Set(((scopeAlumnos as unknown as { id: string }[]) ?? []).map((a) => a.id))
    const { data: activos } = await supabase
      .from('grupo_alumnos')
      .select('alumno_id')
      .is('fecha_salida', null)
    const activosSet = new Set(((activos as unknown as { alumno_id: string }[]) ?? []).map((a) => a.alumno_id))
    alumnosDisponibles = ((scopeAlumnos as unknown as { id: string; nombres: string; apellidos: string }[]) ?? [])
      .filter((a) => scopeIds.has(a.id) && !activosSet.has(a.id))
  }

  // asignaciones y reemplazos
  const [asignacionesRes, reemplazosRes] = await Promise.all([
    supabase.from('grupo_tutor_asignaciones').select('*').eq('grupo_id', grupoId).order('fecha_inicio', { ascending: false }),
    supabase.from('reemplazos_tutor').select('*').eq('grupo_id', grupoId).order('fecha', { ascending: false }),
  ])
  const asignacionesRaw = (asignacionesRes.data as unknown as GrupoTutorAsignacion[]) ?? []
  const reemplazosRaw = (reemplazosRes.data as unknown as ReemplazoTutor[]) ?? []

  const nombreIds = [
    ...new Set([
      ...asignacionesRaw.map((a) => a.tutor_id),
      ...reemplazosRaw.flatMap((r) => [r.tutor_titular_id, r.tutor_suplente_id]),
    ]),
  ]
  const nombres = await resolveNombres(nombreIds)

  const asignaciones: GrupoAsignacionRow[] = asignacionesRaw.map((a) => ({
    id: a.id,
    tutorId: a.tutor_id,
    tutorNombre: nombres[a.tutor_id] ?? '—',
    fechaInicio: a.fecha_inicio,
    fechaFin: a.fecha_fin,
    motivo: a.motivo,
  }))

  const reemplazos: GrupoReemplazoRow[] = reemplazosRaw.map((r) => ({
    id: r.id,
    fecha: r.fecha,
    tutorTitularId: r.tutor_titular_id,
    tutorTitularNombre: nombres[r.tutor_titular_id] ?? '—',
    tutorSuplenteId: r.tutor_suplente_id,
    tutorSuplenteNombre: nombres[r.tutor_suplente_id] ?? '—',
    motivo: r.motivo,
  }))

  // ciclos de rotación del programa
  const { data: ciclosRes } = await supabase
    .from('ciclos_rotacion')
    .select('*')
    .eq('programa_id', grupo.programa_id as string)
    .order('created_at', { ascending: false })
  const ciclosRaw = (ciclosRes as unknown as CicloRotacion[]) ?? []

  let cicloRows: CicloRotacionRow[] = []
  if (ciclosRaw.length) {
    const cicloIds = ciclosRaw.map((c) => c.id)
    const { data: tutoresRes } = await supabase
      .from('ciclo_rotacion_tutores')
      .select('ciclo_id, tutor_id, orden')
      .in('ciclo_id', cicloIds)
      .order('orden', { ascending: true })
    const tutoresRaw = (tutoresRes as unknown as { ciclo_id: string; tutor_id: string; orden: number }[]) ?? []
    const tutoresNombres = await resolveNombres(tutoresRaw.map((t) => t.tutor_id))
    cicloRows = ciclosRaw.map((c) => ({
      ...c,
      tutores: tutoresRaw
        .filter((t) => t.ciclo_id === c.id)
        .map((t) => ({ tutorId: t.tutor_id, tutorNombre: tutoresNombres[t.tutor_id] ?? '—', orden: t.orden })),
    }))
  }

  return {
    grupo: {
      id: grupoId,
      nombre: grupo.nombre as string,
      estado: grupo.estado as GrupoEstado,
      sedeId: grupo.sede_id as string,
      sedeNombre: sede?.name ?? '—',
      programaId: grupo.programa_id as string,
      programaNombre: programa?.name ?? '—',
      cupo: (grupo.cupo as number | null) ?? null,
    },
    alumnos,
    alumnosDisponibles,
    asignaciones,
    reemplazos,
    ciclos: cicloRows,
  }
}

// --- lectura: vistas del tutor ----------------------------------------------

export async function getMisGrupos(fecha: string): Promise<MiGrupoRow[]> {
  const user = await getCurrentUser()
  if (!user) return []
  const supabase = await createClient()

  const selMtos = 'id, grupo_id, fecha_inicio, grupos(id, nombre, sede_id, sedes(name), programas(name))'
  const selReemplazos = 'id, grupo_id, fecha, grupos(id, nombre, sede_id, sedes(name), programas(name))'
  const [asigRes, reempRes] = await Promise.all([
    supabase
      .from('grupo_tutor_asignaciones')
      .select(selMtos)
      .eq('tutor_id', user.id)
      .or(`fecha_fin.is.null,fecha_fin.gte.${fecha}`),
    supabase
      .from('reemplazos_tutor')
      .select(selReemplazos)
      .eq('tutor_suplente_id', user.id)
      .eq('fecha', fecha),
  ])

  const rows: MiGrupoRow[] = []
  for (const r of (asigRes.data as unknown as Array<Record<string, unknown>>) ?? []) {
    const g = r.grupos as Record<string, unknown>
    rows.push({
      grupoId: r.grupo_id as string,
      nombre: g.nombre as string,
      sedeNombre: ((g.sedes as { name: string } | null)?.name ?? '—') as string,
      programaNombre: ((g.programas as { name: string } | null)?.name ?? '—') as string,
      tipo: 'asignado',
      fechaInicio: r.fecha_inicio as string,
    })
  }
  for (const r of (reempRes.data as unknown as Array<Record<string, unknown>>) ?? []) {
    const g = r.grupos as Record<string, unknown>
    rows.push({
      grupoId: r.grupo_id as string,
      nombre: g.nombre as string,
      sedeNombre: ((g.sedes as { name: string } | null)?.name ?? '—') as string,
      programaNombre: ((g.programas as { name: string } | null)?.name ?? '—') as string,
      tipo: 'reemplazo',
      fechaInicio: r.fecha as string,
    })
  }
  return rows
}

export async function getSesionDelDia(grupoId: string, fecha: string): Promise<SesionClase | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('sesiones_clase')
    .select('*')
    .eq('grupo_id', grupoId)
    .eq('fecha', fecha)
    .maybeSingle()
  return (data as unknown as SesionClase) ?? null
}

export async function getSesionConAsistencia(sesionId: string): Promise<SesionAsistenciaData | null> {
  const supabase = await createClient()

  const { data: sesionRes } = await supabase
    .from('sesiones_clase')
    .select('*, grupos(nombre)')
    .eq('id', sesionId)
    .maybeSingle()
  if (!sesionRes) return null

  const sesion = sesionRes as unknown as Record<string, unknown> & SesionClase

  const { data: gaRes } = await supabase
    .from('grupo_alumnos')
    .select('alumno_id, fecha_ingreso, fecha_salida')
    .eq('grupo_id', sesion.grupo_id)
  const activos = ((gaRes as unknown as GrupoAlumno[]) ?? []).filter(
    (ga) =>
      ga.fecha_ingreso <= sesion.fecha &&
      (ga.fecha_salida === null || ga.fecha_salida >= sesion.fecha),
  )

  const alumnoIds = activos.map((a) => a.alumno_id)
  const alumnosById = new Map<string, { nombres: string; apellidos: string }>()
  if (alumnoIds.length) {
    const { data: alumnosRes } = await supabase
      .from('alumnos')
      .select('id, nombres, apellidos')
      .in('id', alumnoIds)
    for (const a of (alumnosRes as unknown as { id: string; nombres: string; apellidos: string }[]) ?? []) {
      alumnosById.set(a.id, { nombres: a.nombres, apellidos: a.apellidos })
    }
  }

  const { data: asistRes } = await supabase
    .from('asistencias')
    .select('alumno_id, estado, observacion')
    .eq('sesion_id', sesionId)
  const asistenciaMap: Record<string, { estado: AsistenciaEstado; observacion?: string | null }> = {}
  for (const a of (asistRes as unknown as { alumno_id: string; estado: AsistenciaEstado; observacion?: string | null }[]) ?? []) {
    asistenciaMap[a.alumno_id] = { estado: a.estado, observacion: a.observacion }
  }

  const { grupos: _grupos, ...sesionData } = sesion
  void _grupos
  return {
    sesion: sesionData as unknown as SesionClase,
    grupoNombre: ((sesion.grupos as { nombre: string } | null)?.nombre ?? '—') as string,
    alumnos: activos.map((a) => ({
      alumnoId: a.alumno_id,
      nombres: alumnosById.get(a.alumno_id)?.nombres ?? '—',
      apellidos: alumnosById.get(a.alumno_id)?.apellidos ?? '',
    })),
    asistencias: asistenciaMap,
  }
}

// --- mutaciones --------------------------------------------------------------

export interface MutResult {
  ok: boolean
  error?: string
  data?: string | number | unknown
}

export async function crearGrupo(input: {
  programaId: string
  sedeId: string
  nombre: string
  cupo?: number | null
  actorId: string
}): Promise<MutResult> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('grupos')
    .insert({
      programa_id: input.programaId,
      sede_id: input.sedeId,
      nombre: input.nombre.trim(),
      cupo: input.cupo ?? null,
      creado_por: input.actorId,
    })
    .select('id')
    .single()
  if (error) {
    if (error.code === '23505') return { ok: false, error: 'Ya existe un grupo con ese nombre en la sede.' }
    return { ok: false, error: error.message }
  }
  const meta = await getRequestMeta()
  await logAudit('GRUPO_CREADO', 'grupos', data.id, meta)
  return { ok: true, data: data.id }
}

export async function asignarAlumnoAGrupo(input: {
  grupoId: string
  alumnoId: string
  fechaIngreso: string
  actorId: string
}): Promise<MutResult> {
  const supabase = await createClient()

  const { data: grupo } = await supabase
    .from('grupos')
    .select('estado, cupo')
    .eq('id', input.grupoId)
    .maybeSingle()
  if (!grupo) return { ok: false, error: 'Grupo no encontrado.' }
  if ((grupo as { estado: string }).estado !== 'activo') {
    return { ok: false, error: 'El grupo está cerrado; no se pueden agregar alumnos.' }
  }

  const cupo = (grupo as { cupo: number | null }).cupo
  if (cupo !== null && cupo !== undefined) {
    const { count } = await supabase
      .from('grupo_alumnos')
      .select('id', { count: 'exact', head: true })
      .eq('grupo_id', input.grupoId)
      .is('fecha_salida', null)
    if ((count ?? 0) >= cupo) {
      return { ok: false, error: `El grupo alcanzó su cupo de ${cupo} alumnos.` }
    }
  }

  const { data: yaExiste } = await supabase
    .from('grupo_alumnos')
    .select('id')
    .eq('alumno_id', input.alumnoId)
    .is('fecha_salida', null)
    .maybeSingle()
  if (yaExiste) return { ok: false, error: 'El alumno ya pertenece a un grupo activo.' }

  const { data, error } = await supabase
    .from('grupo_alumnos')
    .insert({
      grupo_id: input.grupoId,
      alumno_id: input.alumnoId,
      fecha_ingreso: input.fechaIngreso,
      registrado_por: input.actorId,
    })
    .select('id')
    .single()
  if (error) {
    if (error.code === '23505') return { ok: false, error: 'El alumno ya pertenece a un grupo activo.' }
    return { ok: false, error: error.message }
  }
  const meta = await getRequestMeta()
  await logAudit('ALUMNO_ASIGNADO_GRUPO', 'grupo_alumnos', data.id, meta)
  return { ok: true, data: data.id }
}

export async function retirarAlumnoDeGrupo(input: {
  grupoId: string
  alumnoId: string
}): Promise<MutResult> {
  const supabase = await createClient()

  const fechaSalida = hoyISO()
  const { data, error } = await supabase
    .from('grupo_alumnos')
    .update({ fecha_salida: fechaSalida })
    .eq('grupo_id', input.grupoId)
    .eq('alumno_id', input.alumnoId)
    .is('fecha_salida', null)
    .select('id')
    .single()
  if (error) return { ok: false, error: error.message }
  const meta = await getRequestMeta()
  await logAudit('ALUMNO_RETIRADO_GRUPO', 'grupo_alumnos', data.id, meta)
  return { ok: true, data: data.id }
}

export async function asignarTutor(input: {
  grupoId: string
  tutorId: string
  fechaInicio: string
  fechaFin?: string | null
  actorId: string
}): Promise<MutResult> {
  const supabase = await createClient()

  // Pre-chequeo: el tutor no debe estar asignado (vigente) en otro grupo que
  // se solape con el nuevo rango.
  const vFin = input.fechaFin ?? '9999-12-31'
  const { data: ocupado } = await supabase
    .from('grupo_tutor_asignaciones')
    .select('id, grupos(nombre)')
    .eq('tutor_id', input.tutorId)
    .neq('grupo_id', input.grupoId)
    .lte('fecha_inicio', vFin)
    .or(`fecha_fin.is.null,fecha_fin.gte.${input.fechaInicio}`)
    .limit(1)
  if (ocupado && ocupado.length > 0) {
    const g = (ocupado[0] as { grupos: { nombre: string } | null }).grupos
    return { ok: false, error: `El tutor ya tiene una asignación vigente en "${g?.nombre ?? 'otro grupo'}".` }
  }

  const { data, error } = await supabase
    .from('grupo_tutor_asignaciones')
    .insert({
      grupo_id: input.grupoId,
      tutor_id: input.tutorId,
      fecha_inicio: input.fechaInicio,
      fecha_fin: input.fechaFin ?? null,
      motivo: 'otro',
      asignado_por: input.actorId,
    })
    .select('id')
    .single()
  if (error) {
    if (error.code === '23P01') {
      return { ok: false, error: 'El grupo ya tiene un tutor en ese rango de fechas.' }
    }
    if (error.code === '42501') {
      return { ok: false, error: 'No tienes permisos para asignar tutores a este grupo.' }
    }
    return { ok: false, error: error.message }
  }
  const meta = await getRequestMeta()
  await logAudit('TUTOR_ASIGNADO_MANUAL', 'grupo_tutor_asignaciones', data.id, meta)
  return { ok: true, data: data.id }
}

export async function finalizarAsignacion(input: { asignacionId: string }): Promise<MutResult> {
  const supabase = await createClient()
  const meta = await getRequestMeta()
  const { data, error } = await supabase.rpc('finalizar_asignacion_tutor', {
    p_asignacion_id: input.asignacionId,
    p_ip: meta.ip ?? undefined,
    p_user_agent: meta.userAgent ?? undefined,
  })
  if (error) {
    const msg = String(error.message ?? '')
    if (msg.includes('ya finalizada')) return { ok: false, error: 'La asignación ya está finalizada.' }
    if (msg.includes('no encontrada')) return { ok: false, error: 'La asignación no existe.' }
    if (msg.includes('not authenticated')) return { ok: false, error: 'Sesión inválida.' }
    return { ok: false, error: msg }
  }
  return { ok: true, data: String(data ?? '') }
}

export async function crearCicloRotacion(input: {
  programaId: string
  duracionSemanas: number
  fechaInicioCiclo: string
  tutores: { tutorId: string; orden: number }[]
  actorId: string
}): Promise<MutResult> {
  const supabase = await createClient()

  const { data: ciclo, error: cicloError } = await supabase
    .from('ciclos_rotacion')
    .insert({
      programa_id: input.programaId,
      duracion_semanas: input.duracionSemanas,
      fecha_inicio_ciclo: input.fechaInicioCiclo,
      creado_por: input.actorId,
    })
    .select('id')
    .single()
  if (cicloError) return { ok: false, error: cicloError.message }

  const { data, error } = await supabase
    .from('ciclo_rotacion_tutores')
    .insert(
      input.tutores.map((t) => ({
        ciclo_id: ciclo.id,
        tutor_id: t.tutorId,
        orden: t.orden,
      })),
    )
    .select('ciclo_id')

  if (error) {
    if (error.code === '23505') {
      return { ok: false, error: 'Los tutores u órdenes del ciclo no pueden repetirse dentro del mismo ciclo.' }
    }
    return { ok: false, error: error.message }
  }

  const meta = await getRequestMeta()
  await logAudit('CICLO_ROTACION_CREADO', 'ciclos_rotacion', ciclo.id, meta)
  return { ok: true, data: data[0]?.ciclo_id }
}

export async function previsualizarRotacion(input: {
  cicloId: string
  grupoIds: string[]
  numPeriodos: number
}): Promise<{ ok: boolean; error?: string; filas?: PropuestaRotacion[] }> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('previsualizar_rotacion', {
    p_ciclo_id: input.cicloId,
    p_grupos: input.grupoIds,
    p_num_periodos: input.numPeriodos,
  })
  if (error) return { ok: false, error: error.message }
  return { ok: true, filas: (data as unknown as PropuestaRotacion[]) ?? [] }
}

export async function confirmarRotacion(input: {
  cicloId: string
  grupoIds: string[]
  numPeriodos: number
}): Promise<MutResult> {
  const supabase = await createClient()
  const meta = await getRequestMeta()
  const { data, error } = await supabase.rpc('confirmar_rotacion', {
    p_ciclo_id: input.cicloId,
    p_grupos: input.grupoIds,
    p_num_periodos: input.numPeriodos,
    p_ip: meta.ip ?? undefined,
    p_user_agent: meta.userAgent ?? undefined,
  })
  if (error) return { ok: false, error: error.message }
  return { ok: true, data: data as number }
}

export async function registrarReemplazo(input: {
  grupoId: string
  fecha: string
  tutorTitularId: string
  tutorSuplenteId: string
  motivo: TipoReemplazo
  actorId: string
}): Promise<MutResult> {
  const supabase = await createClient()

  // Pre-chequeo legible: el titular debe estar asignado al grupo en esa fecha
  const { data: asignacion } = await supabase
    .from('grupo_tutor_asignaciones')
    .select('id')
    .eq('grupo_id', input.grupoId)
    .eq('tutor_id', input.tutorTitularId)
    .lte('fecha_inicio', input.fecha)
    .or(`fecha_fin.is.null,fecha_fin.gte.${input.fecha}`)
    .maybeSingle()
  if (!asignacion) {
    return { ok: false, error: 'El tutor titular no está asignado a este grupo en esa fecha.' }
  }

  const { data, error } = await supabase
    .from('reemplazos_tutor')
    .insert({
      grupo_id: input.grupoId,
      fecha: input.fecha,
      tutor_titular_id: input.tutorTitularId,
      tutor_suplente_id: input.tutorSuplenteId,
      motivo: input.motivo,
      autorizado_por: input.actorId,
    })
    .select('id')
    .single()
  if (error) {
    if (error.code === '23505') return { ok: false, error: 'Ya existe un reemplazo para ese grupo en esa fecha.' }
    if (error.code === '23514') return { ok: false, error: 'El tútor titular no puede ser igual al suplente.' }
    if (error.code === '42501') return { ok: false, error: 'El suplente no es un tutor de grupo válido para este reemplazo.' }
    return { ok: false, error: error.message }
  }
  const meta = await getRequestMeta()
  await logAudit('REEMPLAZO_TUTOR_REGISTRADO', 'reemplazos_tutor', data.id, meta)
  return { ok: true, data: data.id }
}

export async function abrirSesionDelDia(input: {
  grupoId: string
  fecha: string
  actorId: string
}): Promise<MutResult> {
  const supabase = await createClient()

  const existente = await getSesionDelDia(input.grupoId, input.fecha)
  if (existente) return { ok: true, data: existente.id }

  const { data: tutor } = await supabase.rpc('tutor_autorizado_para_sesion', {
    p_grupo_id: input.grupoId,
    p_fecha: input.fecha,
  })
  if (!tutor) return { ok: false, error: 'No hay un tutor asignado para ese grupo en esa fecha.' }
  if (tutor !== input.actorId) return { ok: false, error: 'No estás autorizado para abrir la sesión de este grupo.' }

  const { data, error } = await supabase
    .from('sesiones_clase')
    .insert({ grupo_id: input.grupoId, fecha: input.fecha, tutor_id: tutor, creado_por: input.actorId })
    .select('id')
    .single()
  if (error) {
    if (error.code === '23505') {
      const duplicada = await getSesionDelDia(input.grupoId, input.fecha)
      if (duplicada) return { ok: true, data: duplicada.id }
    }
    return { ok: false, error: error.message }
  }
  const meta = await getRequestMeta()
  await logAudit('SESION_ABIERTA', 'sesiones_clase', data.id, meta)
  return { ok: true, data: data.id }
}

const ESTADOS_VALIDOS = new Set<AsistenciaEstado>(['presente', 'ausente', 'tarde', 'justificado'])

export async function marcarAsistencia(input: {
  sesionId: string
  asistencias: { alumnoId: string; estado: AsistenciaEstado; observacion?: string | null }[]
  actorId: string
}): Promise<MutResult> {
  if (!input.asistencias.length) return { ok: false, error: 'No hay registros de asistencia.' }
  for (const a of input.asistencias) {
    if (!ESTADOS_VALIDOS.has(a.estado)) return { ok: false, error: `Estado inválido: ${a.estado}` }
  }

  const supabase = await createClient()
  const rows = input.asistencias.map((a) => ({
    sesion_id: input.sesionId,
    alumno_id: a.alumnoId,
    estado: a.estado,
    observacion: a.observacion ?? null,
    registrado_por: input.actorId,
  }))

  const { error } = await supabase
    .from('asistencias')
    .upsert(rows, { onConflict: 'sesion_id,alumno_id' })
  if (error) return { ok: false, error: error.message }

  const meta = await getRequestMeta()
  await logAudit('ASISTENCIA_MARCADA', 'asistencias', input.sesionId, meta)
  return { ok: true }
}

export async function cerrarGrupo(input: { grupoId: string }): Promise<MutResult> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('grupos')
    .update({ estado: 'cerrado' })
    .eq('id', input.grupoId)
    .select('id')
    .single()
  if (error) return { ok: false, error: error.message }
  const meta = await getRequestMeta()
  await logAudit('GRUPO_CERRADO', 'grupos', data.id, meta)
  return { ok: true, data: data.id }
}

export async function eliminarGrupo(input: { grupoId: string }): Promise<MutResult> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('grupos')
    .delete()
    .eq('id', input.grupoId)
    .select('id')
    .single()
  if (error) return { ok: false, error: error.message }
  const meta = await getRequestMeta()
  await logAudit('GRUPO_ELIMINADO', 'grupos', data.id, meta)
  return { ok: true, data: data.id }
}

// --- sede_programas (junction admin, solo COORDINADOR_GENERAL) --------------

export interface SedeProgramaPair {
  sedeId: string
  programaId: string
}

export async function getSedeProgramas(): Promise<{
  sedes: CampoSelect[]
  programas: CampoSelect[]
  pares: SedeProgramaPair[]
}> {
  const supabase = await createClient()
  const { data: sedes } = await supabase
    .from('sedes')
    .select('id, name')
    .eq('is_active', true)
    .order('name')
  const programas = await getProgramasCatalogo()
  const { data: pares } = await supabase
    .from('sede_programas')
    .select('sede_id, programa_id')
  return {
    sedes: (sedes as unknown as CampoSelect[]) ?? [],
    programas: programas.map((p) => ({ id: p.id, name: p.name })),
    pares: ((pares as unknown as { sede_id: string; programa_id: string }[]) ?? []).map((p) => ({
      sedeId: p.sede_id,
      programaId: p.programa_id,
    })),
  }
}

export async function agregarSedePrograma(input: {
  sedeId: string
  programaId: string
}): Promise<MutResult> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('sede_programas')
    .upsert(
      { sede_id: input.sedeId, programa_id: input.programaId },
      { onConflict: 'sede_id,programa_id', ignoreDuplicates: true },
    )
    .select('sede_id')
    .maybeSingle()
  if (error) return { ok: false, error: error.message }
  const meta = await getRequestMeta()
  await logAudit('SEDE_PROGRAMA_ASOCIADO', 'sede_programas', `${input.sedeId}:${input.programaId}`, meta)
  return { ok: true, data: data?.sede_id }
}

export async function quitarSedePrograma(input: {
  sedeId: string
  programaId: string
}): Promise<MutResult> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('sede_programas')
    .delete()
    .eq('sede_id', input.sedeId)
    .eq('programa_id', input.programaId)
  if (error) return { ok: false, error: error.message }
  const meta = await getRequestMeta()
  await logAudit('SEDE_PROGRAMA_DESASOCIADO', 'sede_programas', `${input.sedeId}:${input.programaId}`, meta)
  return { ok: true }
}