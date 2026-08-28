import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import type { Sede, Programa } from '@/types/database'

// --- helpers -----------------------------------------------------------

export interface RequestMeta {
  ip: string | null
  userAgent: string | null
}

export async function getRequestMeta(): Promise<RequestMeta> {
  const h = await headers()
  return {
    ip: (h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || null) as string | null,
    userAgent: h.get('user-agent') || null,
  }
}

async function logAudit(
  action: string,
  entity: string,
  entityId?: string | null,
  meta?: RequestMeta,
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
    // Best effort: logging must never break a catalog mutation
  }
}

interface CascadeQuery {
  includeInactive?: boolean
}

// --- servicio cascada (País → Departamento → Ciudad / Municipio → Barrio) --------

export interface PaisOption {
  id: string
  name: string
  code: string | null
  is_active: boolean
}

export interface DepartamentoOption extends PaisOption {
  country_id: string
}

export interface MunicipioOption extends PaisOption {
  departamento_id: string
}

export interface BarrioOption extends PaisOption {
  municipio_id: string
}

export async function getPaises(opts: CascadeQuery = {}): Promise<PaisOption[]> {
  const supabase = await createClient()
  const q = supabase.from('countries').select('id, name, code, is_active').order('name')
  const { data } = opts.includeInactive ? await q : await q.eq('is_active', true)
  return ((data ?? []) as PaisOption[])
}

export async function getDepartamentos(
  countryId?: string | null,
  opts: CascadeQuery = {},
): Promise<DepartamentoOption[]> {
  const supabase = await createClient()
  const q = supabase
    .from('departamentos')
    .select('id, country_id, name, code, is_active')
    .order('name')
  let query = countryId ? q.eq('country_id', countryId) : q
  if (!opts.includeInactive) query = query.eq('is_active', true)
  const { data } = await query
  return ((data ?? []) as DepartamentoOption[])
}

export async function getMunicipios(
  departamentoId?: string | null,
  opts: CascadeQuery = {},
): Promise<MunicipioOption[]> {
  const supabase = await createClient()
  const q = supabase
    .from('municipios')
    .select('id, departamento_id, name, is_active')
    .order('name')
  let query = departamentoId ? q.eq('departamento_id', departamentoId) : q
  if (!opts.includeInactive) query = query.eq('is_active', true)
  const { data } = await query
  return ((data ?? []) as MunicipioOption[])
}

export async function getBarrios(
  municipioId?: string | null,
  opts: CascadeQuery = {},
): Promise<BarrioOption[]> {
  const supabase = await createClient()
  const q = supabase.from('barrios').select('id, municipio_id, name, is_active').order('name')
  let query = municipioId ? q.eq('municipio_id', municipioId) : q
  if (!opts.includeInactive) query = query.eq('is_active', true)
  const { data } = await query
  return ((data ?? []) as BarrioOption[])
}

// --- tabla del catálogo territorial (incluye inactivos) ---------------

export interface TerritorioRow {
  id: string
  name: string
  code: string | null
  is_active: boolean
  parent: string | null
  parentId: string | null
}

export interface TerritorioTableData {
  paises: TerritorioRow[]
  departamentos: TerritorioRow[]
  municipios: TerritorioRow[]
  barrios: TerritorioRow[]
}

export async function getTerritorioTableData(): Promise<TerritorioTableData> {
  const supabase = await createClient()

  const [paises, departamentos, municipios, barrios] = await Promise.all([
    supabase.from('countries').select('id, name, code, is_active').order('name'),
    supabase.from('departamentos').select('id, country_id, name, code, is_active').order('name'),
    supabase.from('municipios').select('id, departamento_id, name, is_active').order('name'),
    supabase.from('barrios').select('id, municipio_id, name, is_active').order('name'),
  ])

  const paisById = new Map<string, { name: string }>((paises.data ?? []).map((p) => [p.id, p]))
  const deptoById = new Map<string, { name: string }>((departamentos.data ?? []).map((d) => [d.id, d]))
  const munById = new Map<string, { name: string }>((municipios.data ?? []).map((m) => [m.id, m]))

  const paisesRows = ((paises.data ?? []) as PaisOption[]).map((p) => ({
    id: p.id,
    name: p.name,
    code: p.code,
    is_active: p.is_active,
    parent: null,
    parentId: null,
  }))

  const departamentosRows = ((departamentos.data ?? []) as DepartamentoOption[]).map((d) => ({
    id: d.id,
    name: d.name,
    code: d.code,
    is_active: d.is_active,
    parent: paisById.get(d.country_id)?.name ?? null,
    parentId: d.country_id,
  }))

  const municipiosRows = ((municipios.data ?? []) as MunicipioOption[]).map((m) => ({
    id: m.id,
    name: m.name,
    code: null,
    is_active: m.is_active,
    parent: deptoById.get(m.departamento_id)?.name ?? null,
    parentId: m.departamento_id,
  }))

  const barriosRows = ((barrios.data ?? []) as BarrioOption[]).map((b) => ({
    id: b.id,
    name: b.name,
    code: null,
    is_active: b.is_active,
    parent: munById.get(b.municipio_id)?.name ?? null,
    parentId: b.municipio_id,
  }))

  return {
    paises: paisesRows,
    departamentos: departamentosRows,
    municipios: municipiosRows,
    barrios: barriosRows,
  }
}

// --- sedes -------------------------------------------------------------

export interface SedeCatalogo extends Sede {
  pais: string
  departamento: string
  municipio: string
  barrio: string | null
}

export async function getSedesCatalogo(): Promise<SedeCatalogo[]> {
  const supabase = await createClient()

  const { data: sedes } = await supabase
    .from('sedes')
    .select('id, name, municipio_id, barrio_id, address, is_active, created_at')
    .order('name')

  const rows = (sedes as unknown as Sede[]) ?? []
  if (rows.length === 0) return []

  const municipioIds = [...new Set(rows.map((s) => s.municipio_id))]

  const [municipios, barrios, departamentos, paises] = await Promise.all([
    supabase.from('municipios').select('id, departamento_id, name').in('id', municipioIds),
    supabase.from('barrios').select('id, municipio_id, name'),
    supabase.from('departamentos').select('id, country_id, name'),
    supabase.from('countries').select('id, name'),
  ])

  const munById = new Map((municipios.data ?? []).map((m) => [m.id, m]))
  const barById = new Map((barrios.data ?? []).map((b) => [b.id, b]))
  const deptoById = new Map((departamentos.data ?? []).map((d) => [d.id, d]))
  const paisById = new Map((paises.data ?? []).map((c) => [c.id, c]))

  return rows.map((s) => {
    const municipio = munById.get(s.municipio_id)
    const departamento = municipio ? deptoById.get(municipio.departamento_id) : undefined
    const pais = departamento ? paisById.get(departamento.country_id) : undefined

    return {
      ...s,
      municipio: municipio?.name ?? '—',
      departamento: departamento?.name ?? '—',
      pais: pais?.name ?? '—',
      barrio: s.barrio_id ? (barById.get(s.barrio_id)?.name ?? null) : null,
    } as SedeCatalogo
  })
}

// --- programas -----------------------------------------------------------

export async function getProgramasCatalogo(): Promise<Programa[]> {
  const supabase = await createClient()

  const { data } = await supabase.from('programas').select('*').order('name')

  return (data as unknown as Programa[]) ?? []
}

// --- opciones para el formulario de sedes (selects en cascada) -----------

export interface SedeFormOptions {
  paises: { id: string; name: string }[]
  departamentos: { id: string; country_id: string; name: string }[]
  municipios: { id: string; departamento_id: string; name: string }[]
  barrios: { id: string; municipio_id: string; name: string }[]
}

export async function getSedeFormOptions(): Promise<SedeFormOptions> {
  const [paises, departamentos, municipios, barrios] = await Promise.all([
    getPaises(),
    getDepartamentos(),
    getMunicipios(),
    getBarrios(),
  ])

  return { paises, departamentos, municipios, barrios }
}

// --- mutators (RLS: solo COORDINADOR_GENERAL) ---------------------------

interface WriteResult {
  data: string | null
  error: { message: string; code?: string } | null
}

function unwrapRemoteError(error: unknown): { message: string; code?: string } | null {
  if (!error) return null
  const e = error as { message?: string; code?: string }
  return { message: e.message ?? 'Error de base de datos.', code: e.code }
}

// --- países ---------------------------------------------------------------

export async function createPais(
  input: { name: string; code: string; isActive?: boolean },
  meta: RequestMeta,
): Promise<WriteResult> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('countries')
    .insert({ name: input.name, code: input.code, is_active: input.isActive ?? true })
    .select('id')
    .single()

  if (!error && data) {
    await logAudit('catalog.create', 'pais', data.id, meta)
  }
  return { data: (data?.id as string) ?? null, error: unwrapRemoteError(error) }
}

export async function updatePais(
  id: string,
  input: { name: string; code: string; isActive?: boolean },
  meta: RequestMeta,
): Promise<WriteResult> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('countries')
    .update({ name: input.name, code: input.code, is_active: input.isActive ?? true })
    .eq('id', id)

  if (!error) await logAudit('catalog.update', 'pais', id, meta)
  return { data: null, error: unwrapRemoteError(error) }
}

export async function setPaisActive(id: string, isActive: boolean, meta: RequestMeta): Promise<WriteResult> {
  const supabase = await createClient()
  const { error } = await supabase.from('countries').update({ is_active: isActive }).eq('id', id)
  if (!error) await logAudit(isActive ? 'catalog.activate' : 'catalog.deactivate', 'pais', id, meta)
  return { data: null, error: unwrapRemoteError(error) }
}

// --- departamentos ---------------------------------------------------------

export async function createDepartamento(
  input: { countryId: string; name: string; code?: string | null; isActive?: boolean },
  meta: RequestMeta,
): Promise<WriteResult> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('departamentos')
    .insert({ country_id: input.countryId, name: input.name, code: input.code ?? null, is_active: input.isActive ?? true })
    .select('id')
    .single()

  if (!error && data) {
    await logAudit('catalog.create', 'departamento', data.id, meta)
  }
  return { data: (data?.id as string) ?? null, error: unwrapRemoteError(error) }
}

export async function updateDepartamento(
  id: string,
  input: { name: string; code?: string | null; isActive?: boolean },
  meta: RequestMeta,
): Promise<WriteResult> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('departamentos')
    .update({ name: input.name, code: input.code ?? null, is_active: input.isActive ?? true })
    .eq('id', id)

  if (!error) await logAudit('catalog.update', 'departamento', id, meta)
  return { data: null, error: unwrapRemoteError(error) }
}

export async function setDepartamentoActive(id: string, isActive: boolean, meta: RequestMeta): Promise<WriteResult> {
  const supabase = await createClient()
  const { error } = await supabase.from('departamentos').update({ is_active: isActive }).eq('id', id)
  if (!error) await logAudit(isActive ? 'catalog.activate' : 'catalog.deactivate', 'departamento', id, meta)
  return { data: null, error: unwrapRemoteError(error) }
}

// --- municipios ----------------------------------------------------------

export async function createMunicipio(
  input: { departamentoId: string; name: string; isActive?: boolean },
  meta: RequestMeta,
): Promise<WriteResult> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('municipios')
    .insert({ departamento_id: input.departamentoId, name: input.name, is_active: input.isActive ?? true })
    .select('id')
    .single()

  if (!error && data) {
    await logAudit('catalog.create', 'municipio', data.id, meta)
  }
  return { data: (data?.id as string) ?? null, error: unwrapRemoteError(error) }
}

export async function updateMunicipio(
  id: string,
  input: { name: string; isActive?: boolean },
  meta: RequestMeta,
): Promise<WriteResult> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('municipios')
    .update({ name: input.name, is_active: input.isActive ?? true })
    .eq('id', id)
  if (!error) await logAudit('catalog.update', 'municipio', id, meta)
  return { data: null, error: unwrapRemoteError(error) }
}

export async function setMunicipioActive(id: string, isActive: boolean, meta: RequestMeta): Promise<WriteResult> {
  const supabase = await createClient()
  const { error } = await supabase.from('municipios').update({ is_active: isActive }).eq('id', id)
  if (!error) await logAudit(isActive ? 'catalog.activate' : 'catalog.deactivate', 'municipio', id, meta)
  return { data: null, error: unwrapRemoteError(error) }
}

// --- barrios --------------------------------------------------------------

export async function createBarrio(
  input: { municipioId: string; name: string; isActive?: boolean },
  meta: RequestMeta,
): Promise<WriteResult> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('barrios')
    .insert({ municipio_id: input.municipioId, name: input.name, is_active: input.isActive ?? true })
    .select('id')
    .single()

  if (!error && data) {
    await logAudit('catalog.create', 'barrio', data.id, meta)
  }
  return { data: (data?.id as string) ?? null, error: unwrapRemoteError(error) }
}

export async function updateBarrio(
  id: string,
  input: { name: string; isActive?: boolean },
  meta: RequestMeta,
): Promise<WriteResult> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('barrios')
    .update({ name: input.name, is_active: input.isActive ?? true })
    .eq('id', id)
  if (!error) await logAudit('catalog.update', 'barrio', id, meta)
  return { data: null, error: unwrapRemoteError(error) }
}

export async function setBarrioActive(id: string, isActive: boolean, meta: RequestMeta): Promise<WriteResult> {
  const supabase = await createClient()
  const { error } = await supabase.from('barrios').update({ is_active: isActive }).eq('id', id)
  if (!error) await logAudit(isActive ? 'catalog.activate' : 'catalog.deactivate', 'barrio', id, meta)
  return { data: null, error: unwrapRemoteError(error) }
}

// --- sedes ----------------------------------------------------------------

export async function createSede(
  input: { name: string; municipioId: string; barrioId?: string | null; address?: string | null },
  meta: RequestMeta,
): Promise<WriteResult> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('sedes')
    .insert({
      name: input.name,
      municipio_id: input.municipioId,
      barrio_id: input.barrioId ?? null,
      address: input.address ?? null,
    })
    .select('id')
    .single()

  if (!error && data) {
    await logAudit('catalog.create', 'sede', data.id, meta)
  }
  return { data: (data?.id as string) ?? null, error: unwrapRemoteError(error) }
}

export async function updateSede(
  id: string,
  input: { name: string; municipioId: string; barrioId?: string | null; address?: string | null; isActive?: boolean },
  meta: RequestMeta,
): Promise<WriteResult> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('sedes')
    .update({
      name: input.name,
      municipio_id: input.municipioId,
      barrio_id: input.barrioId ?? null,
      address: input.address ?? null,
      is_active: input.isActive ?? true,
    })
    .eq('id', id)

  if (!error) await logAudit('catalog.update', 'sede', id, meta)
  return { data: null, error: unwrapRemoteError(error) }
}

export async function setSedeActive(id: string, isActive: boolean, meta: RequestMeta): Promise<WriteResult> {
  const supabase = await createClient()
  const { error } = await supabase.from('sedes').update({ is_active: isActive }).eq('id', id)
  if (!error) await logAudit(isActive ? 'catalog.activate' : 'catalog.deactivate', 'sede', id, meta)
  return { data: null, error: unwrapRemoteError(error) }
}

// --- programas ---------------------------------------------------------------

export async function createPrograma(
  input: { name: string; description?: string | null },
  meta: RequestMeta,
): Promise<WriteResult> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('programas')
    .insert({ name: input.name, description: input.description ?? null })
    .select('id')
    .single()

  if (!error && data) {
    await logAudit('catalog.create', 'programa', data.id, meta)
  }
  return { data: (data?.id as string) ?? null, error: unwrapRemoteError(error) }
}

export async function updatePrograma(
  id: string,
  input: { name: string; description?: string | null },
  meta: RequestMeta,
): Promise<WriteResult> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('programas')
    .update({ name: input.name, description: input.description ?? null })
    .eq('id', id)

  if (!error) await logAudit('catalog.update', 'programa', id, meta)
  return { data: null, error: unwrapRemoteError(error) }
}

export async function setProgramaActive(id: string, isActive: boolean, meta: RequestMeta): Promise<WriteResult> {
  const supabase = await createClient()
  const { error } = await supabase.from('programas').update({ is_active: isActive }).eq('id', id)
  if (!error) await logAudit(isActive ? 'catalog.activate' : 'catalog.deactivate', 'programa', id, meta)
  return { data: null, error: unwrapRemoteError(error) }
}