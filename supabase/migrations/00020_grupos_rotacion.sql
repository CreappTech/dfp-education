-- ============================================================
-- 00020: Módulo Grupos & Rotación — tablas de grupos/rotación/asistencia
-- spec: §3.1 a §3.11 (la función grupo_en_mi_alcance se crea después de grupos)
-- ============================================================

-- 3.1 Extensión requerida para la restricción de exclusión (RN-G01) ----------
create extension if not exists btree_gist;

-- 3.4 Tabla grupos ------------------------------------------------------------
create table public.grupos (
  id uuid primary key default gen_random_uuid(),
  programa_id uuid not null references public.programas (id),
  sede_id uuid not null references public.sedes (id),
  nombre text not null,
  estado text not null default 'activo' check (estado in ('activo', 'cerrado')),
  creado_por uuid not null references public.perfiles (id),
  created_at timestamptz not null default now(),
  unique (programa_id, sede_id, nombre)
);

-- 3.5 Tabla grupo_alumnos (membresía histórica) ------------------------------
create table public.grupo_alumnos (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos (id),
  alumno_id uuid not null references public.alumnos (id),
  fecha_ingreso date not null default current_date,
  fecha_salida date,
  registrado_por uuid not null references public.perfiles (id),
  created_at timestamptz not null default now()
);

-- RN-P03 / S-A01: un alumno no tiene dos membresías activas simultáneas
create unique index una_membresia_activa_por_alumno
  on public.grupo_alumnos (alumno_id)
  where fecha_salida is null;

-- 3.6 Tabla grupo_tutor_asignaciones (rotación planificada) ------------------
create table public.grupo_tutor_asignaciones (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos (id),
  tutor_id uuid not null references public.perfiles (id),
  fecha_inicio date not null,
  fecha_fin date,
  motivo text not null default 'rotacion_programada'
    check (motivo in ('rotacion_programada', 'reemplazo_extendido', 'otro')),
  asignado_por uuid not null references public.perfiles (id),
  created_at timestamptz not null default now()
);

-- RN-G01: no puede haber dos tutores vigentes al mismo tiempo en el mismo grupo
alter table public.grupo_tutor_asignaciones
  add constraint no_solape_tutor
  exclude using gist (
    grupo_id with =,
    daterange(fecha_inicio, coalesce(fecha_fin, 'infinity'::date), '[]') with &&
  );

create index idx_gta_tutor on public.grupo_tutor_asignaciones (tutor_id);
create index idx_gta_grupo on public.grupo_tutor_asignaciones (grupo_id);

-- 3.7 Tablas de configuración del ciclo de rotación --------------------------
create table public.ciclos_rotacion (
  id uuid primary key default gen_random_uuid(),
  programa_id uuid not null references public.programas (id),
  duracion_semanas int not null default 4 check (duracion_semanas > 0),
  fecha_inicio_ciclo date not null,
  estado text not null default 'activo' check (estado in ('activo', 'cerrado')),
  creado_por uuid not null references public.perfiles (id),
  created_at timestamptz not null default now()
);

create table public.ciclo_rotacion_tutores (
  ciclo_id uuid not null references public.ciclos_rotacion (id),
  tutor_id uuid not null references public.perfiles (id),
  orden int not null,
  primary key (ciclo_id, tutor_id),
  unique (ciclo_id, orden)
);

-- 3.8 Tabla reemplazos_tutor (excepción puntual) ------------------------------
create table public.reemplazos_tutor (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos (id),
  fecha date not null,
  tutor_titular_id uuid not null references public.perfiles (id),
  tutor_suplente_id uuid not null references public.perfiles (id),
  motivo text not null check (motivo in ('incapacidad', 'permiso', 'otro')),
  autorizado_por uuid not null references public.perfiles (id),
  created_at timestamptz not null default now(),
  unique (grupo_id, fecha),
  check (tutor_suplente_id <> tutor_titular_id)
);

-- 3.9 Tabla sesiones_clase ----------------------------------------------------
create table public.sesiones_clase (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos (id),
  fecha date not null,
  tutor_id uuid not null references public.perfiles (id),
  creado_por uuid not null references public.perfiles (id),
  created_at timestamptz not null default now(),
  unique (grupo_id, fecha)
);

-- 3.10 Tabla asistencias ------------------------------------------------------
create table public.asistencias (
  id uuid primary key default gen_random_uuid(),
  sesion_id uuid not null references public.sesiones_clase (id),
  alumno_id uuid not null references public.alumnos (id),
  estado text not null check (estado in ('presente', 'ausente', 'tarde', 'justificado')),
  observacion text,
  registrado_por uuid not null references public.perfiles (id),
  created_at timestamptz not null default now(),
  unique (sesion_id, alumno_id)
);

-- 3.3 (cont.) Alcance de un grupo para el usuario actual ---------------------
-- (antes de reemplazo_valido, que lo referencia en su cuerpo)
create or replace function public.grupo_en_mi_alcance(p_grupo_id uuid)
returns boolean
language plpgsql
stable security definer
set search_path to ''
as $$
declare
  v_role public.user_role := public.user_role();
  v_g public.grupos%rowtype;
begin
  select * into v_g from public.grupos where id = p_grupo_id;
  if not found then return false; end if;
  if v_role = 'COORDINADOR_GENERAL' then return true; end if;
  if v_role = 'COORDINADOR_PROGRAMA' then
    return v_g.programa_id = public.ctx_programa_id()
       and v_g.sede_id = any(public.sedes_de_mi_programa());
  end if;
  if v_role in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS') then
    return v_g.sede_id = any(public.usuario_sedes_ids());
  end if;
  if v_role = 'TUTOR_GRUPO' then
    return exists (
      select 1 from public.grupo_tutor_asignaciones a
      where a.grupo_id = v_g.id and a.tutor_id = auth.uid()
    );
  end if;
  return false;
end;
$$;

-- 3.8 (validación) reemplazo_valido: titular vigente + suplente TUTOR_GRUPO
-- activo + grupo en el alcance del actor. Creada después de grupo_en_mi_alcance
-- (su cuerpo SQL lo referencia).
create or replace function public.reemplazo_valido(
  p_grupo_id uuid,
  p_fecha date,
  p_titular_id uuid,
  p_suplente_id uuid
) returns boolean
language sql
stable security definer
set search_path to ''
as $$
  select
    exists (
      select 1 from public.grupo_tutor_asignaciones a
      where a.grupo_id = p_grupo_id
        and a.tutor_id = p_titular_id
        and p_fecha between a.fecha_inicio and coalesce(a.fecha_fin, p_fecha)
    )
    and exists (
      select 1 from public.memberships m
      where m.user_id = p_suplente_id and m.role = 'TUTOR_GRUPO' and m.is_active
    )
    and public.grupo_en_mi_alcance(p_grupo_id);
$$;

-- 3.11 Funciones de resolución de autorización y de generación de rotación ----
-- Tutor autorizado para una sesión: reemplazo puntual primero, rotación después.
create or replace function public.tutor_autorizado_para_sesion(p_grupo_id uuid, p_fecha date)
returns uuid
language sql
stable security definer
set search_path to ''
as $$
  select coalesce(
    (select tutor_suplente_id from public.reemplazos_tutor
      where grupo_id = p_grupo_id and fecha = p_fecha),
    (select tutor_id from public.grupo_tutor_asignaciones
      where grupo_id = p_grupo_id
        and p_fecha between fecha_inicio and coalesce(fecha_fin, p_fecha))
  );
$$;

-- PREVIEW: solo computa el calendario round-robin sin insertar nada.
create or replace function public.previsualizar_rotacion(
  p_ciclo_id uuid,
  p_grupos uuid[],
  p_num_periodos int
) returns table (
  grupo_id uuid,
  tutor_id uuid,
  fecha_inicio date,
  fecha_fin date
)
language plpgsql
stable security definer
set search_path to ''
as $$
declare
  v_num_tutores int;
  v_num_grupos int := array_length(p_grupos, 1);
  v_tutores uuid[];
  v_fecha_inicio date;
  v_semanas int;
  v_periodo int;
  v_pos int;
  v_i int;
begin
  select duracion_semanas, fecha_inicio_ciclo into v_semanas, v_fecha_inicio
    from public.ciclos_rotacion where id = p_ciclo_id;
  if not found then raise exception 'ciclo % no encontrado', p_ciclo_id; end if;

  select array_agg(tutor_id order by orden) into v_tutores
    from public.ciclo_rotacion_tutores where ciclo_id = p_ciclo_id;
  v_num_tutores := array_length(v_tutores, 1);

  if v_num_tutores is null or v_num_tutores = 0 then
    raise exception 'el ciclo % no tiene tutores asignados', p_ciclo_id;
  end if;
  if v_num_grupos is null or v_num_grupos = 0 then
    raise exception 'se requieren al menos un grupo';
  end if;

  for v_periodo in 0..p_num_periodos - 1 loop
    for v_i in 0..v_num_grupos - 1 loop
      v_pos := (v_periodo * v_num_grupos + v_i) % v_num_tutores;
      grupo_id := p_grupos[v_i + 1];
      tutor_id := v_tutores[v_pos + 1];
      fecha_inicio := (v_fecha_inicio + (v_periodo * v_semanas) * interval '1 week')::date;
      fecha_fin     := (v_fecha_inicio + ((v_periodo + 1) * v_semanas) * interval '1 week' - interval '1 day')::date;
      return next;
    end loop;
  end loop;
end;
$$;

-- CONFIRM: valida solapamiento contra asignaciones existentes y persiste.
create or replace function public.confirmar_rotacion(
  p_ciclo_id uuid,
  p_grupos uuid[],
  p_num_periodos int,
  p_ip inet default null,
  p_user_agent text default null
) returns int
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := auth.uid();
  v_fila record;
  v_count int := 0;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if public.user_role() not in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA') then
    raise exception 'forbidden: solo coordinadores generan rotación';
  end if;

  -- Bloquea re-generación sobre rangos ya cubiertos (RN-G01).
  if exists (
    select 1
    from public.previsualizar_rotacion(p_ciclo_id, p_grupos, p_num_periodos) r
    join public.grupo_tutor_asignaciones a on a.grupo_id = r.grupo_id
      and daterange(r.fecha_inicio, coalesce(r.fecha_fin, 'infinity'::date), '[]')
          && daterange(a.fecha_inicio, coalesce(a.fecha_fin, 'infinity'::date), '[]')
  ) then
    raise exception 'no_solape: la rotación se solapa con asignaciones existentes; cierra el ciclo anterior o ajusta grupos/periodos';
  end if;

  for v_fila in
    select * from public.previsualizar_rotacion(p_ciclo_id, p_grupos, p_num_periodos)
  loop
    insert into public.grupo_tutor_asignaciones
      (grupo_id, tutor_id, fecha_inicio, fecha_fin, motivo, asignado_por)
    values
      (v_fila.grupo_id, v_fila.tutor_id, v_fila.fecha_inicio, v_fila.fecha_fin,
       'rotacion_programada', v_uid);
    v_count := v_count + 1;
  end loop;

  update public.ciclos_rotacion set estado = 'cerrado' where id = p_ciclo_id;
  perform public.log_audit('ROTACION_GENERADA', 'ciclos_rotacion', p_ciclo_id, p_ip, p_user_agent);
  return v_count;
end;
$$;

-- Grants de funciones ---------------------------------------
grant execute on function public.grupo_en_mi_alcance(uuid) to authenticated;
grant execute on function public.reemplazo_valido(uuid, date, uuid, uuid) to authenticated;
grant execute on function public.tutor_autorizado_para_sesion(uuid, date) to authenticated;
grant execute on function public.previsualizar_rotacion(uuid, uuid[], int) to authenticated;
grant execute on function public.confirmar_rotacion(uuid, uuid[], int, inet, text) to authenticated;