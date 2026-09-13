-- ============================================================
-- 00019: Módulo Grupos & Rotación — alumnos materializada + sede_programas
-- spec: §3.2 y §3.3 (sin la función que depende de `grupos`)
-- ============================================================

-- 3.2 Tabla alumnos (materialización de solicitudes confirmadas) -------------
create table public.alumnos (
  id uuid primary key default gen_random_uuid(),
  solicitud_id uuid not null unique references public.solicitudes (id),
  nombres text not null,
  apellidos text not null,
  fecha_nacimiento date not null,
  menor_edad boolean not null,
  tipo_documento text not null,
  numero_documento text not null,
  sexo text check (sexo in ('M', 'F', 'O')),
  programa_id uuid not null references public.programas (id),
  sede_id uuid not null references public.sedes (id),
  created_at timestamptz not null default now()
);

-- Función de llenado (SECURITY DEFINER: evade la RLS propia, corre como owner)
create or replace function public.registrar_alumno_desde_solicitud()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.alumnos
    (solicitud_id, nombres, apellidos, fecha_nacimiento, menor_edad,
     tipo_documento, numero_documento, sexo, programa_id, sede_id)
  values
    (NEW.id, NEW.nombres, NEW.apellidos, NEW.fecha_nacimiento, NEW.menor_edad,
     NEW.tipo_documento, NEW.numero_documento, NEW.sexo, NEW.programa_id, NEW.sede_id)
  on conflict (solicitud_id) do nothing;
  return null;
end;
$$;

drop trigger if exists trg_alumno_desde_confirmado on public.solicitudes;
create trigger trg_alumno_desde_confirmado
  after insert or update of estado on public.solicitudes
  for each row
  when (NEW.estado = 'confirmado')
  execute function public.registrar_alumno_desde_solicitud();

-- Backfill idempotente: materializa las solicitudes ya confirmadas
-- antes de esta migración (mismo flujo que el trigger).
insert into public.alumnos
  (solicitud_id, nombres, apellidos, fecha_nacimiento, menor_edad,
   tipo_documento, numero_documento, sexo, programa_id, sede_id)
select s.id, s.nombres, s.apellidos, s.fecha_nacimiento, s.menor_edad,
       s.tipo_documento, s.numero_documento, s.sexo, s.programa_id, s.sede_id
from public.solicitudes s
where s.estado = 'confirmado'
on conflict (solicitud_id) do nothing;

-- 3.3 Tabla sede_programas + helper sedes_de_mi_programa ---------------------
create table public.sede_programas (
  sede_id uuid not null references public.sedes (id) on delete cascade,
  programa_id uuid not null references public.programas (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (sede_id, programa_id)
);

create index idx_sede_programas_programa on public.sede_programas (programa_id);

-- Alcance de sedes del contexto activo (para este módulo)
create or replace function public.sedes_de_mi_programa()
returns uuid[]
language plpgsql
stable security definer
set search_path to ''
as $$
declare
  v_role public.user_role := public.user_role();
  v_programa uuid := public.ctx_programa_id();
  v_sede uuid := public.ctx_sede_id();
  v_pais uuid := public.ctx_country_id();
begin
  if v_role = 'COORDINADOR_GENERAL' then
    return array(select s.id from public.sedes s where s.is_active order by s.id);
  end if;
  -- Coordinador de programa: sedes que ofrecen el programa de su contexto
  if v_programa is not null and v_sede is null then
    return array(
      select sp.sede_id
      from public.sede_programas sp
      join public.sedes s on s.id = sp.sede_id and s.is_active
      where sp.programa_id = v_programa
      order by sp.sede_id
    );
  end if;
  -- Contexto activo con sede explícita
  if v_sede is not null then
    return array[v_sede];
  end if;
  -- Contexto de país → sedes del país
  if v_pais is not null then
    return array(
      select s.id
      from public.sedes s
      join public.municipios m on m.id = s.municipio_id
      join public.departamentos d on d.id = m.departamento_id
      where d.country_id = v_pais and s.is_active
      order by s.id
    );
  end if;
  return array[]::uuid[];
end;
$$;

grant execute on function public.sedes_de_mi_programa() to authenticated;