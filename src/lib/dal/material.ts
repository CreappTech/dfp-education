import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from './profile'
import { getProgramasCatalogo, getRequestMeta } from './catalogos'
import { hoyColombia } from '@/lib/hoy'
import type {
  InventarioEstado,
  MaterialUnidad,
  MotivoNoEntrega,
} from '@/types/database'

export interface MutResult {
  ok: boolean
  error?: string
  data?: string | number | unknown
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

function hoyISO(): string {
  return hoyColombia()
}

// --- tipos de salida --------------------------------------------------------

export interface ModuloRow {
  id: string
  nombre: string
  descripcion: string | null
  orden: number
  programaId: string
  programaNombre: string
  materiales: number
}

export interface MaterialRow {
  id: string
  nombre: string
  descripcion: string | null
  unidad: MaterialUnidad
  moduloId: string
  moduloNombre: string
  programaId: string
  programaNombre: string
}

export interface SedeInventarioRow {
  sedeId: string
  sedeNombre: string
  inventarioId: string | null
  solicitado: number
  recibido: number | null
  estado: InventarioEstado | null
  estudiantes: number
  entregados: number
  faltantes: number
}

export interface ModuloDetalle {
  modulo: {
    id: string
    nombre: string
    descripcion: string | null
    orden: number
    programaId: string
    programaNombre: string
  }
  materiales: (MaterialRow & { sedes: SedeInventarioRow[] })[]
}

export interface MaterialDetalle {
  material: {
    id: string
    nombre: string
    descripcion: string | null
    unidad: MaterialUnidad
    moduloId: string
    moduloNombre: string
    programaId: string
    programaNombre: string
  }
  filasSede: SedeInventarioRow[]
  totales: { solicitado: number; recibido: number; entregado: number; estudiantes: number }
}

export interface GrupoDistribucionOption {
  grupoId: string
  nombre: string
  sedeId: string
  sedeNombre: string
  programaId: string
  programaNombre: string
}

export interface EstudianteDistribucionRow {
  alumnoId: string
  nombres: string
  apellidos: string
  entregado: boolean
  fechaEntrega: string | null
  motivoNoEntrega: MotivoNoEntrega | null
  notas: string | null
}

export interface DistribucionDetalle {
  grupo: GrupoDistribucionOption
  material: { id: string; nombre: string; unidad: MaterialUnidad; moduloNombre: string }
  inventarioSedeId: string | null
  stockSolicitado: number
  stockRecibido: number | null
  estudiantes: EstudianteDistribucionRow[]
}

// --- sedes en el alcance del usuario (unión de ambos helpers) ----------------

async function sedesEnMiAlcance(): Promise<string[]> {
  const supabase = await createClient()
  const ids: string[] = []
  const [a, b] = await Promise.all([
    supabase.rpc('sedes_de_mi_programa'),
    supabase.rpc('usuario_sedes_ids'),
  ])
  ids.push(...((a.data as unknown as string[]) ?? []))
  ids.push(...((b.data as unknown as string[]) ?? []))
  return [...new Set(ids)]
}

async function sedeNames(ids: string[]): Promise<Record<string, string>> {
  if (ids.length === 0) return {}
  const supabase = await createClient()
  const { data } = await supabase
    .from('sedes')
    .select('id, name')
    .eq('is_active', true)
  const map: Record<string, string> = {}
  for (const s of (data as unknown as { id: string; name: string }[]) ?? []) {
    if (ids.includes(s.id)) map[s.id] = s.name
  }
  return map
}

// --- lectura: catálogo de módulos y materiales -------------------------------

export async function getModulosList(): Promise<ModuloRow[]> {
  const supabase = await createClient()
  const [{ data: modulos }, { data: materiales }] = await Promise.all([
    supabase
      .from('modulos')
      .select('id, nombre, descripcion, orden, programas(name)')
      .eq('activo', true)
      .order('orden'),
    supabase.from('materiales').select('modulo_id').eq('activo', true),
  ])
  const porModulo: Record<string, number> = {}
  for (const m of (materiales as unknown as { modulo_id: string }[]) ?? []) {
    porModulo[m.modulo_id] = (porModulo[m.modulo_id] ?? 0) + 1
  }
  return ((modulos as unknown as Array<Record<string, unknown>>) ?? []).map((m) => {
    const programa = (m.programas as { name: string } | null) ?? null
    return {
      id: m.id as string,
      nombre: m.nombre as string,
      descripcion: (m.descripcion as string | null) ?? null,
      orden: m.orden as number,
      programaId: m.programa_id as string,
      programaNombre: programa?.name ?? '—',
      materiales: porModulo[m.id as string] ?? 0,
    }
  })
}

export async function getMaterialesList(): Promise<MaterialRow[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('materiales')
    .select('id, nombre, descripcion, unidad, modulos!inner(id, nombre, programa_id, programas(name))')
    .eq('activo', true)
    .order('nombre')
  return ((data as unknown as Array<Record<string, unknown>>) ?? []).map((m) => {
    const mod = (m.modulos as Record<string, unknown>) ?? {}
    const programa = (mod.programas as { name: string } | null) ?? null
    return {
      id: m.id as string,
      nombre: m.nombre as string,
      descripcion: (m.descripcion as string | null) ?? null,
      unidad: m.unidad as MaterialUnidad,
      moduloId: mod.id as string,
      moduloNombre: mod.nombre as string,
      programaId: mod.programa_id as string,
      programaNombre: programa?.name ?? '—',
    }
  })
}

/** Estudiantes activos (con membresía vigente en un grupo) por sede de un programa. */
async function estudiantesActivosPorSede(
  supabase: Awaited<ReturnType<typeof createClient>>,
  programaId: string,
): Promise<Record<string, number>> {
  const { data } = await supabase
    .from('grupo_alumnos')
    .select('grupos!inner(sede_id)')
    .eq('grupos.programa_id', programaId)
    .is('fecha_salida', null)
  const porSede: Record<string, number> = {}
  for (const row of (data as unknown as Array<{ grupos: { sede_id: string } }>) ?? []) {
    const sede = row.grupos?.sede_id
    if (sede) porSede[sede] = (porSede[sede] ?? 0) + 1
  }
  return porSede
}

/** Concatena el resumen de stock por sede de un material (módulo + distribución). */
async function sedesDeMaterial(
  supabase: Awaited<ReturnType<typeof createClient>>,
  materialId: string,
  programaId: string,
): Promise<{ filasSede: SedeInventarioRow[]; entregado: number; estudiantes: number; solicitado: number; recibido: number }> {
  const [invRes, distRes, alumnosPorSede] = await Promise.all([
    supabase
      .from('inventario_sede')
      .select('id, material_id, sede_id, cantidad_solicitada, cantidad_recibida, estado, sedes(name)')
      .eq('material_id', materialId),
    supabase.from('distribucion_alumno').select('inventario_sede_id, entregado'),
    estudiantesActivosPorSede(supabase, programaId),
  ])
  const inventarios = (invRes.data as unknown as Array<Record<string, unknown>>) ?? []
  const distribuciones = (distRes.data as unknown as { inventario_sede_id: string; entregado: boolean }[]) ?? []

  const entregadosPorInv: Record<string, number> = {}
  let totalEntregado = 0
  for (const d of distribuciones) {
    if (d.entregado) {
      entregadosPorInv[d.inventario_sede_id] = (entregadosPorInv[d.inventario_sede_id] ?? 0) + 1
      totalEntregado += 1
    }
  }

  const filasMap = new Map<string, SedeInventarioRow>()
  for (const inv of inventarios) {
    const sedeId = inv.sede_id as string
    const sede = (inv.sedes as { name: string } | null) ?? null
    const entregados = entregadosPorInv[inv.id as string] ?? 0
    const estudiantes = alumnosPorSede[sedeId] ?? 0
    filasMap.set(sedeId, {
      sedeId,
      sedeNombre: sede?.name ?? '—',
      inventarioId: inv.id as string,
      solicitado: inv.cantidad_solicitada as number,
      recibido: (inv.cantidad_recibida as number | null) ?? null,
      estado: (inv.estado as InventarioEstado) ?? null,
      estudiantes,
      entregados,
      faltantes: Math.max(0, estudiantes - entregados),
    })
  }

  // Sedes con estudiantes pero sin solicitud todavía → fila "sin requerimiento"
  for (const [sedeId, estudiantes] of Object.entries(alumnosPorSede)) {
    if (!filasMap.has(sedeId)) {
      filasMap.set(sedeId, {
        sedeId,
        sedeNombre: '—',
        inventarioId: null,
        solicitado: 0,
        recibido: null,
        estado: null,
        estudiantes,
        entregados: 0,
        faltantes: estudiantes,
      })
    }
  }

  const nombres = await sedeNames([...filasMap.keys()])
  for (const [id, row] of filasMap) {
    if (row.sedeNombre === '—') row.sedeNombre = nombres[id] ?? '—'
  }

  const filas = [...filasMap.values()].sort((a, b) => a.sedeNombre.localeCompare(b.sedeNombre))
  const totalEstudiantes = Object.values(alumnosPorSede).reduce((s, n) => s + n, 0)
  const totalSolicitado = filas.reduce((s, f) => s + f.solicitado, 0)
  const totalRecibido = filas.reduce((s, f) => s + (f.recibido ?? 0), 0)

  return { filasSede: filas, entregado: totalEntregado, estudiantes: totalEstudiantes, solicitado: totalSolicitado, recibido: totalRecibido }
}

export async function getModuloDetalle(moduloId: string): Promise<ModuloDetalle | null> {
  const supabase = await createClient()
  const { data: modRes } = await supabase
    .from('modulos')
    .select('id, nombre, descripcion, orden, programa_id, programas(name)')
    .eq('id', moduloId)
    .maybeSingle()
  if (!modRes) return null

  const mod = modRes as unknown as Record<string, unknown>
  const programa = (mod.programas as { name: string } | null) ?? null
  const { data: matRes } = await supabase
    .from('materiales')
    .select('id, nombre, descripcion, unidad')
    .eq('modulo_id', moduloId)
    .eq('activo', true)
    .order('nombre')

  const materiales: ModuloDetalle['materiales'] = []
  for (const m of (matRes as unknown as Array<Record<string, unknown>>) ?? []) {
    const det = await sedesDeMaterial(supabase, m.id as string, mod.programa_id as string)
    materiales.push({
      id: m.id as string,
      nombre: m.nombre as string,
      descripcion: (m.descripcion as string | null) ?? null,
      unidad: m.unidad as MaterialUnidad,
      moduloId: moduloId,
      moduloNombre: mod.nombre as string,
      programaId: mod.programa_id as string,
      programaNombre: programa?.name ?? '—',
      sedes: det.filasSede,
    })
  }

  return {
    modulo: {
      id: moduloId,
      nombre: mod.nombre as string,
      descripcion: (mod.descripcion as string | null) ?? null,
      orden: mod.orden as number,
      programaId: mod.programa_id as string,
      programaNombre: programa?.name ?? '—',
    },
    materiales,
  }
}

export async function getMaterialDetalle(materialId: string): Promise<MaterialDetalle | null> {
  const supabase = await createClient()
  const { data: matRes } = await supabase
    .from('materiales')
    .select('id, nombre, descripcion, unidad, modulos!inner(id, nombre, programa_id, programas(name))')
    .eq('id', materialId)
    .maybeSingle()
  if (!matRes) return null

  const m = matRes as unknown as Record<string, unknown>
  const mod = (m.modulos as Record<string, unknown>) ?? {}
  const programa = (mod.programas as { name: string } | null) ?? null
  const { filasSede, entregado, estudiantes, solicitado, recibido } = await sedesDeMaterial(
    supabase,
    materialId,
    mod.programa_id as string,
  )

  return {
    material: {
      id: materialId,
      nombre: m.nombre as string,
      descripcion: (m.descripcion as string | null) ?? null,
      unidad: m.unidad as MaterialUnidad,
      moduloId: mod.id as string,
      moduloNombre: mod.nombre as string,
      programaId: mod.programa_id as string,
      programaNombre: programa?.name ?? '—',
    },
    filasSede,
    totales: { solicitado, recibido, entregado, estudiantes },
  }
}

// --- lectura: formularios de alta -------------------------------------------

export async function getMaterialFormData(): Promise<{
  programas: { id: string; name: string }[]
  sedes: { id: string; name: string }[]
  modulos: { id: string; nombre: string; programaId: string; programaNombre: string }[]
  materiales: MaterialRow[]
}> {
  const user = await getCurrentUser()
  const supabase = await createClient()
  const catalogo = await getProgramasCatalogo()
  const programas = (user?.programaId
    ? catalogo.filter((p) => p.id === user.programaId)
    : catalogo
  ).map((p) => ({ id: p.id, name: p.name }))
  const [modulosRes, sedesIds] = await Promise.all([
    supabase
      .from('modulos')
      .select('id, nombre, programa_id, programas(name)')
      .eq('activo', true)
      .order('orden'),
    sedesEnMiAlcance(),
  ])

  const modulos = ((modulosRes.data as unknown as Array<Record<string, unknown>>) ?? []).map((mod) => {
    const programa = (mod.programas as { name: string } | null) ?? null
    return {
      id: mod.id as string,
      nombre: mod.nombre as string,
      programaId: mod.programa_id as string,
      programaNombre: programa?.name ?? '—',
    }
  })

  const nombres = await sedeNames(sedesIds)
  const sedes = sedesIds
    .filter((id) => nombres[id])
    .map((id) => ({ id, name: nombres[id] }))
    .sort((a, b) => a.name.localeCompare(b.name))

  const materiales = await getMaterialesList()

  return {
    programas,
    sedes,
    modulos,
    materiales,
  }
}

// --- lectura: distribución (vista del tutor) ---------------------------------

export async function getGruposDelTutor(): Promise<GrupoDistribucionOption[]> {
  const user = await getCurrentUser()
  if (!user) return []
  const supabase = await createClient()
  const hoy = hoyISO()
  const { data } = await supabase
    .from('grupo_tutor_asignaciones')
    .select('grupo_id, grupos(id, nombre, sede_id, programa_id, sedes(name), programas(name))')
    .eq('tutor_id', user.id)
    .or(`fecha_fin.is.null,fecha_fin.gte.${hoy}`)
  const rows: GrupoDistribucionOption[] = []
  for (const r of (data as unknown as Array<Record<string, unknown>>) ?? []) {
    const g = (r.grupos as Record<string, unknown>) ?? {}
    rows.push({
      grupoId: r.grupo_id as string,
      nombre: g.nombre as string,
      sedeId: g.sede_id as string,
      sedeNombre: ((g.sedes as { name: string } | null)?.name ?? '—') as string,
      programaId: g.programa_id as string,
      programaNombre: ((g.programas as { name: string } | null)?.name ?? '—') as string,
    })
  }
  return rows
}

export async function getMaterialesDelTutor(): Promise<MaterialRow[]> {
  return getMaterialesList()
}

export async function getDistribucionDetalle(
  grupoId: string,
  materialId: string,
): Promise<DistribucionDetalle | null> {
  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) return null

  const { data: grupoRes } = await supabase
    .from('grupos')
    .select('id, nombre, sede_id, programa_id, sedes(name), programas(name)')
    .eq('id', grupoId)
    .maybeSingle()
  if (!grupoRes) return null
  const g = grupoRes as unknown as Record<string, unknown>

  const { data: matRes } = await supabase
    .from('materiales')
    .select('id, nombre, unidad, modulos!inner(id, nombre)')
    .eq('id', materialId)
    .maybeSingle()
  if (!matRes) return null
  const m = matRes as unknown as Record<string, unknown>
  const mod = (m.modulos as Record<string, unknown>) ?? {}

  const sedeId = g.sede_id as string
  const inventarioRes = await supabase
    .from('inventario_sede')
    .select('id, cantidad_solicitada, cantidad_recibida')
    .eq('material_id', materialId)
    .eq('sede_id', sedeId)
    .maybeSingle()
  const inv = (inventarioRes.data as unknown as { id: string; cantidad_solicitada: number; cantidad_recibida: number | null } | null) ?? null

  const estudiantesRes = await supabase
    .from('grupo_alumnos')
    .select('alumno_id, alumnos(nombres, apellidos)')
    .eq('grupo_id', grupoId)
    .is('fecha_salida', null)
  const estudiantesRaw = (estudiantesRes.data as unknown as Array<{ alumno_id: string; alumnos: { nombres: string; apellidos: string } | null }>) ?? []

  const porAlumno: Record<string, { entregado: boolean; fecha_entrega: string | null; motivo_no_entrega: MotivoNoEntrega | null; notas: string | null }> = {}
  if (inv) {
    const { data: distRes } = await supabase
      .from('distribucion_alumno')
      .select('alumno_id, entregado, fecha_entrega, motivo_no_entrega, notas')
      .eq('inventario_sede_id', inv.id)
    for (const d of (distRes as unknown as Array<{ alumno_id: string; entregado: boolean; fecha_entrega: string | null; motivo_no_entrega: MotivoNoEntrega | null; notas: string | null }>) ?? []) {
      porAlumno[d.alumno_id] = d
    }
  }

  const estudiantes: EstudianteDistribucionRow[] = estudiantesRaw.map((e) => {
    const prev = porAlumno[e.alumno_id]
    return {
      alumnoId: e.alumno_id,
      nombres: e.alumnos?.nombres ?? '—',
      apellidos: e.alumnos?.apellidos ?? '',
      entregado: prev?.entregado ?? false,
      fechaEntrega: prev?.fecha_entrega ?? null,
      motivoNoEntrega: prev?.motivo_no_entrega ?? null,
      notas: prev?.notas ?? null,
    }
  })

  return {
    grupo: {
      grupoId,
      nombre: g.nombre as string,
      sedeId,
      sedeNombre: ((g.sedes as { name: string } | null)?.name ?? '—') as string,
      programaId: g.programa_id as string,
      programaNombre: ((g.programas as { name: string } | null)?.name ?? '—') as string,
    },
    material: {
      id: materialId,
      nombre: m.nombre as string,
      unidad: m.unidad as MaterialUnidad,
      moduloNombre: mod.nombre as string,
    },
    inventarioSedeId: inv?.id ?? null,
    stockSolicitado: inv?.cantidad_solicitada ?? 0,
    stockRecibido: inv?.cantidad_recibida ?? null,
    estudiantes,
  }
}

// --- mutaciones -------------------------------------------------------------

export async function crearModulo(input: {
  programaId: string
  nombre: string
  descripcion?: string | null
  orden: number
  actorId: string
}): Promise<MutResult> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('modulos')
    .insert({
      programa_id: input.programaId,
      nombre: input.nombre.trim(),
      descripcion: input.descripcion?.trim() || null,
      orden: input.orden,
      creado_por: input.actorId,
    })
    .select('id')
    .single()
  if (error) {
    if (error.code === '23505') return { ok: false, error: 'Ya existe un módulo con ese nombre en el programa.' }
    return { ok: false, error: error.message }
  }
  const meta = await getRequestMeta()
  await logAudit('MODULO_CREADO', 'modulos', data.id, meta)
  return { ok: true, data: data.id }
}

export async function crearMaterial(input: {
  moduloId: string
  nombre: string
  descripcion?: string | null
  unidad: MaterialUnidad
  actorId: string
}): Promise<MutResult> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('materiales')
    .insert({
      modulo_id: input.moduloId,
      nombre: input.nombre.trim(),
      descripcion: input.descripcion?.trim() || null,
      unidad: input.unidad,
      creado_por: input.actorId,
    })
    .select('id')
    .single()
  if (error) {
    if (error.code === '23505') return { ok: false, error: 'Ya existe un material con ese nombre en el módulo.' }
    return { ok: false, error: error.message }
  }
  const meta = await getRequestMeta()
  await logAudit('MATERIAL_CREADO', 'materiales', data.id, meta)
  return { ok: true, data: data.id }
}

export async function solicitarMaterial(input: {
  materialId: string
  sedeId: string
  cantidadSolicitada: number
  notas?: string | null
  actorId: string
}): Promise<MutResult> {
  const supabase = await createClient()
  // Upsert: si ya existe inventario para (material, sede) solo se actualiza la
  // cantidad solicitada/notas; cantidad_recibida se conserva y el trigger
  // recalculó el estado.
  const { data, error } = await supabase
    .from('inventario_sede')
    .upsert(
      {
        material_id: input.materialId,
        sede_id: input.sedeId,
        cantidad_solicitada: input.cantidadSolicitada,
        notas: input.notas?.trim() || null,
        solicitado_por: input.actorId,
      },
      { onConflict: 'material_id,sede_id' },
    )
    .select('id, cantidad_solicitada, cantidad_recibida')
    .single()
  if (error) return { ok: false, error: error.message }

  const meta = await getRequestMeta()
  await logAudit('INVENTARIO_SOLICITADO', 'inventario_sede', data.id, meta)
  return { ok: true, data: data.id }
}

export async function recibirMaterial(input: {
  inventarioSedeId: string
  cantidadRecibida: number
  notas?: string | null
}): Promise<MutResult> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('inventario_sede')
    .update({
      cantidad_recibida: input.cantidadRecibida,
      notas: input.notas?.trim() || null,
    })
    .eq('id', input.inventarioSedeId)
    .select('id')
    .single()
  if (error) return { ok: false, error: error.message }
  const meta = await getRequestMeta()
  await logAudit('INVENTARIO_RECIBIDO', 'inventario_sede', data.id, meta)
  return { ok: true, data: data.id }
}

export async function registrarDistribucion(input: {
  inventarioSedeId: string
  distribuciones: {
    alumnoId: string
    entregado: boolean
    motivoNoEntrega?: MotivoNoEntrega | null
    notas?: string | null
  }[]
  actorId: string
}): Promise<MutResult> {
  if (input.distribuciones.length === 0) return { ok: false, error: 'No hay estudiantes para registrar.' }
  const supabase = await createClient()
  const hoy = hoyISO()
  const rows = input.distribuciones.map((d) => ({
    inventario_sede_id: input.inventarioSedeId,
    alumno_id: d.alumnoId,
    entregado: d.entregado,
    fecha_entrega: d.entregado ? hoy : null,
    motivo_no_entrega: d.entregado ? null : (d.motivoNoEntrega ?? null),
    notas: d.notas?.trim() || null,
    registrado_por: input.actorId,
  }))
  const { error } = await supabase
    .from('distribucion_alumno')
    .upsert(rows, { onConflict: 'inventario_sede_id,alumno_id' })
  if (error) return { ok: false, error: error.message }

  const meta = await getRequestMeta()
  for (const r of rows) {
    const action = r.entregado ? 'MATERIAL_DISTRIBUIDO' : 'MATERIAL_NO_ENTREGADO'
    await logAudit(action, 'distribucion_alumno', undefined, meta)
  }
  return { ok: true }
}