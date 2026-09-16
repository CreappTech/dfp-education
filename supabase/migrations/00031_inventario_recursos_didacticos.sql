-- ============================================================
-- 00031: Módulo Inventario de Recursos Didácticos
--
-- Estructura: Programa → Modulo → Material + Inventario por
-- sede + Distribución por alumno (con control de faltantes).
--
-- Flujo: SOLICITAR → RECIBIR → DISTRIBUIR (tutor registra la
-- entrega por alumno, o el motivo de no entrega).
--
-- Permisos: coordinadores administran stock; tutores solo
-- registran distribuciones sobre alumnos de sus grupos.
-- ============================================================

-- ============ 1. tabla modulos =============================================
create table public.modulos (
  id uuid primary key default gen_random_uuid(),
  programa_id uuid not null references public.programas (id) on delete cascade,
  nombre text not null,
  descripcion text,
  orden int not null default 1 check (orden > 0),
  activo boolean not null default true,
  creado_por uuid not null references public.perfiles (id),
  created_at timestamptz not null default now(),
  unique (programa_id, nombre)
);

create index idx_modulos_programa on public.modulos (programa_id);

-- ============ 2. tabla materiales ==========================================
create table public.materiales (
  id uuid primary key default gen_random_uuid(),
  modulo_id uuid not null references public.modulos (id) on delete cascade,
  nombre text not null,
  descripcion text,
  unidad text not null default 'pieza' check (unidad in ('pieza', 'kit', 'paquete')),
  activo boolean not null default true,
  creado_por uuid not null references public.perfiles (id),
  created_at timestamptz not null default now(),
  unique (modulo_id, nombre)
);

create index idx_materiales_modulo on public.materiales (modulo_id);

-- ============ 3. tabla inventario_sede =====================================
create table public.inventario_sede (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.materiales (id) on delete cascade,
  sede_id uuid not null references public.sedes (id) on delete cascade,
  cantidad_solicitada int not null default 0 check (cantidad_solicitada >= 0),
  cantidad_recibida int check (cantidad_recibida >= 0),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'parcial', 'completo')),
  solicitado_por uuid not null references public.perfiles (id),
  fecha_solicitud timestamptz not null default now(),
  fecha_recepcion timestamptz,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (material_id, sede_id)
);

create index idx_inventario_sede_material on public.inventario_sede (material_id);
create index idx_inventario_sede_sede on public.inventario_sede (sede_id);

-- estado y fecha de recepción se calculan solos al cambiar cantidades
create or replace function public.set_estado_inventario()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if new.cantidad_recibida is null or new.cantidad_recibida = 0 then
    new.estado := 'pendiente';
  elsif new.cantidad_recibida < new.cantidad_solicitada then
    new.estado := 'parcial';
  else
    new.estado := 'completo';
  end if;
  if tg_op = 'UPDATE' and old.cantidad_recibida is distinct from new.cantidad_recibida
     and new.cantidad_recibida > 0 then
    new.fecha_recepcion := coalesce(old.fecha_recepcion, now());
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_inventario_estado
  before insert or update on public.inventario_sede
  for each row execute function public.set_estado_inventario();

-- ============ 4. tabla distribucion_alumno =================================
create table public.distribucion_alumno (
  id uuid primary key default gen_random_uuid(),
  inventario_sede_id uuid not null references public.inventario_sede (id) on delete cascade,
  alumno_id uuid not null references public.alumnos (id) on delete cascade,
  entregado boolean not null default false,
  fecha_entrega date,
  motivo_no_entrega text
    check (motivo_no_entrega in ('ausente', 'no_retiro', 'material_insuficiente',
                                 'retiro_programa', 'danado', 'otro')),
  notas text,
  registrado_por uuid not null references public.perfiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (inventario_sede_id, alumno_id)
);

create index idx_distribucion_alumno on public.distribucion_alumno (inventario_sede_id);
create index idx_distribucion_alumno_alumno on public.distribucion_alumno (alumno_id);

-- ============ 5. helpers de alcance ========================================
-- Alcance de un módulo para el usuario actual.
create or replace function public.modulo_en_mi_alcance(p_modulo_id uuid)
returns boolean
language plpgsql
stable security definer
set search_path to ''
as $$
declare
  v_role public.user_role := public.user_role();
  v_mod public.modulos%rowtype;
begin
  select * into v_mod from public.modulos where id = p_modulo_id;
  if not found then return false; end if;
  if v_role = 'COORDINADOR_GENERAL' then return true; end if;
  if v_role = 'COORDINADOR_PROGRAMA' then
    return v_mod.programa_id = public.ctx_programa_id();
  end if;
  if v_role in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS') then
    return exists (
      select 1 from public.sede_programas sp
      where sp.programa_id = v_mod.programa_id
        and sp.sede_id = any (public.usuario_sedes_ids())
    );
  end if;
  if v_role = 'TUTOR_GRUPO' then
    return exists (
      select 1
      from public.grupos g
      where g.programa_id = v_mod.programa_id
        and (
          exists (select 1 from public.grupo_tutor_asignaciones gta
                  where gta.grupo_id = g.id and gta.tutor_id = auth.uid()
                    and gta.fecha_inicio <= current_date
                    and (gta.fecha_fin is null or gta.fecha_fin >= current_date))
          or exists (select 1 from public.reemplazos_tutor r
                     where r.grupo_id = g.id and r.tutor_suplente_id = auth.uid())
        )
    );
  end if;
  return false;
end;
$$;

-- Alcance de un material (delegado al módulo).
create or replace function public.material_en_mi_alcance(p_material_id uuid)
returns boolean
language sql
stable security definer
set search_path to ''
as $$
  select exists (
    select 1 from public.materiales m
    join public.modulos mod on mod.id = m.modulo_id
    where m.id = p_material_id
      and public.modulo_en_mi_alcance(mod.id)
  );
$$;

-- Alcance de un registro de inventario por sede.
create or replace function public.inventario_en_mi_alcance(p_inventario_id uuid)
returns boolean
language plpgsql
stable security definer
set search_path to ''
as $$
declare
  v_role public.user_role := public.user_role();
  v_inv public.inventario_sede%rowtype;
begin
  select * into v_inv from public.inventario_sede where id = p_inventario_id;
  if not found then return false; end if;
  if v_role = 'COORDINADOR_GENERAL' then return true; end if;
  if v_role = 'COORDINADOR_PROGRAMA' then
    return v_inv.sede_id = any (public.sedes_de_mi_programa())
       and public.material_en_mi_alcance(v_inv.material_id);
  end if;
  if v_role in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS') then
    return v_inv.sede_id = any (public.usuario_sedes_ids());
  end if;
  if v_role = 'TUTOR_GRUPO' then
    return exists (
      select 1
      from public.materiales mat
      join public.modulos mod on mod.id = mat.modulo_id
      join public.grupos g on g.programa_id = mod.programa_id and g.sede_id = v_inv.sede_id
      where mat.id = v_inv.material_id
        and (
          exists (select 1 from public.grupo_tutor_asignaciones gta
                  where gta.grupo_id = g.id and gta.tutor_id = auth.uid()
                    and gta.fecha_inicio <= current_date
                    and (gta.fecha_fin is null or gta.fecha_fin >= current_date))
          or exists (select 1 from public.reemplazos_tutor r
                     where r.grupo_id = g.id and r.tutor_suplente_id = auth.uid())
        )
    );
  end if;
  return false;
end;
$$;

-- ¿Un tutor puede registrar la distribución a un alumno específico?
-- (el alumno debe ser miembro activo de un grupo del tutor en la
--  misma sede+programa que el inventario).
create or replace function public.tutor_puede_distribuir(
  p_inventario_sede_id uuid,
  p_alumno_id uuid
) returns boolean
language sql
stable security definer
set search_path to ''
as $$
  select exists (
    select 1
    from public.inventario_sede inv
    join public.materiales mat on mat.id = inv.material_id
    join public.modulos mod on mod.id = mat.modulo_id
    join public.grupos g on g.programa_id = mod.programa_id and g.sede_id = inv.sede_id
    join public.grupo_alumnos ga on ga.grupo_id = g.id and ga.alumno_id = p_alumno_id
       and ga.fecha_salida is null
    where inv.id = p_inventario_sede_id
      and (
        exists (select 1 from public.grupo_tutor_asignaciones gta
                where gta.grupo_id = g.id and gta.tutor_id = auth.uid()
                  and gta.fecha_inicio <= current_date
                  and (gta.fecha_fin is null or gta.fecha_fin >= current_date))
        or exists (select 1 from public.reemplazos_tutor r
                   where r.grupo_id = g.id and r.tutor_suplente_id = auth.uid())
      )
  );
$$;

-- ============ 6. RLS ========================================================
alter table public.modulos enable row level security;
alter table public.materiales enable row level security;
alter table public.inventario_sede enable row level security;
alter table public.distribucion_alumno enable row level security;

-- ---- modulos ----
create policy modulos_select on public.modulos
  for select to authenticated
  using (public.modulo_en_mi_alcance(id));

create policy modulos_insert on public.modulos
  for insert to authenticated
  with check (
    public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA')
    and (public.user_role() = 'COORDINADOR_GENERAL'
         or programa_id = public.ctx_programa_id())
  );

create policy modulos_update on public.modulos
  for update to authenticated
  using (public.modulo_en_mi_alcance(id))
  with check (
    public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA')
    and (public.user_role() = 'COORDINADOR_GENERAL'
         or programa_id = public.ctx_programa_id())
  );

-- ---- materiales ----
create policy materiales_select on public.materiales
  for select to authenticated
  using (public.material_en_mi_alcance(id));

create policy materiales_insert on public.materiales
  for insert to authenticated
  with check (
    public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA')
    and public.modulo_en_mi_alcance(modulo_id)
  );

create policy materiales_update on public.materiales
  for update to authenticated
  using (public.material_en_mi_alcance(id))
  with check (
    public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA')
    and public.modulo_en_mi_alcance(modulo_id)
  );

-- ---- inventario_sede ----
create policy inventario_select on public.inventario_sede
  for select to authenticated
  using (public.inventario_en_mi_alcance(id));

create policy inventario_insert on public.inventario_sede
  for insert to authenticated
  with check (
    public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA',
                           'COORDINADOR_SEDE', 'COORDINADOR_PAIS')
    and (
      public.user_role() = 'COORDINADOR_GENERAL'
      or (public.user_role() = 'COORDINADOR_PROGRAMA'
          and sede_id = any (public.sedes_de_mi_programa())
          and public.material_en_mi_alcance(material_id))
      or (public.user_role() in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS')
          and sede_id = any (public.usuario_sedes_ids())
          and public.material_en_mi_alcance(material_id))
    )
  );

create policy inventario_update on public.inventario_sede
  for update to authenticated
  using (public.inventario_en_mi_alcance(id))
  with check (
    public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA',
                           'COORDINADOR_SEDE', 'COORDINADOR_PAIS')
    and public.inventario_en_mi_alcance(id)
  );

-- ---- distribucion_alumno ----
create policy distribucion_select on public.distribucion_alumno
  for select to authenticated
  using (
    public.inventario_en_mi_alcance(inventario_sede_id)
    or public.tutor_puede_distribuir(inventario_sede_id, alumno_id)
  );

create policy distribucion_insert on public.distribucion_alumno
  for insert to authenticated
  with check (
    public.tutor_puede_distribuir(inventario_sede_id, alumno_id)
    or (
      public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA',
                             'COORDINADOR_SEDE', 'COORDINADOR_PAIS')
      and public.inventario_en_mi_alcance(inventario_sede_id)
    )
  );

create policy distribucion_update on public.distribucion_alumno
  for update to authenticated
  using (
    public.tutor_puede_distribuir(inventario_sede_id, alumno_id)
    or (
      public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA',
                             'COORDINADOR_SEDE', 'COORDINADOR_PAIS')
      and public.inventario_en_mi_alcance(inventario_sede_id)
    )
  )
  with check (
    public.tutor_puede_distribuir(inventario_sede_id, alumno_id)
    or (
      public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA',
                             'COORDINADOR_SEDE', 'COORDINADOR_PAIS')
      and public.inventario_en_mi_alcance(inventario_sede_id)
    )
  );

-- ============ 7. grants ====================================================
revoke all on table
  public.modulos, public.materiales, public.inventario_sede,
  public.distribucion_alumno
from anon, public;

grant select, insert, update on public.modulos to authenticated;
grant select, insert, update on public.materiales to authenticated;
grant select, insert, update on public.inventario_sede to authenticated;
grant select, insert, update on public.distribucion_alumno to authenticated;

grant execute on function public.modulo_en_mi_alcance(uuid) to authenticated;
grant execute on function public.material_en_mi_alcance(uuid) to authenticated;
grant execute on function public.inventario_en_mi_alcance(uuid) to authenticated;
grant execute on function public.tutor_puede_distribuir(uuid, uuid) to authenticated;