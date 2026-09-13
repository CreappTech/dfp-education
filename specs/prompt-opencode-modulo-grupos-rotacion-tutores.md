# Prompt para OpenCode: Módulo de Grupos, Rotación de Tutores y Asistencia

> **Fase**: Fase 2 — Gestión Pedagógica y Grupos (extiende Business.md, aún no está en el catálogo Features.md F01–F17 de Fase 1).
> **Prerrequisitos**: la base real del repositorio (no la documentación ideal): aplicación shell en `src/app/dashboard/*`, autenticación por membresías (`memberships` + `active_context`, migraciones 00001–00017), catálogo territorial (`countries/departamentos/municipios/barrios/sedes/programas`), flujo de solicitudes `pendiente → confirmado/rechazado` (00010, RPC `registrar_solicitud` / `cambiar_estado_solicitud`) y `audit_log` append-only (00001). Este módulo reutiliza ese cimiento — no lo reemplaza.
> **Stack**: Next.js 16 App Router, TypeScript 5.x, Supabase (PostgreSQL + RLS + Auth), Tailwind CSS 4, shadcn/ui, Zod, react-hook-form (verificado: `next` 16.3.2, `zod` 4.x, `@supabase/supabase-js` 2.x en `package.json`).

---

## 0. Historial de corrección frente a la versión previa del spec

Esta versión corrige el spec original, que estaba escrito contra un estado idealizado del proyecto que no coincide con el repositorio. Correcciones aplicadas (verificadas contra `supabase/migrations/` y `src/`):

| # | Corrección | Evidencia en el repo |
|---|---|---|
| C1 | Las tablas `usuarios` y `alumnos` **no existen** → se usan `perfiles(id)` y una nueva tabla `alumnos` materializada desde `solicitudes` confirmadas | `00001_initial_schema.sql`, `00010_solicitudes_consentimientos.sql` |
| C2 | No existe `authorize()`, `current_user_programas()`, `current_user_sedes()` ni rol `superadmin` → se usan `public.user_role()`, `ctx_programa_id()`, `ctx_sede_id()`, `usuario_sedes_ids()` y el enum en mayúsculas (`COORDINADOR_GENERAL`, `COORDINADOR_PROGRAMA`, `TUTOR_GRUPO`, …) | `00005_memberships.sql`, `00016_users_module_update.sql`, `00017_fix_user_role.sql` |
| C3 | `usuario_sedes_ids()` devuelve **todas** las sedes para `COORDINADOR_PROGRAMA` sin sede de contexto → se añade `sede_programas` (junction programa↔sede) y `sedes_de_mi_programa()` para el alcance del módulo | `00010_solicitudes_consentimientos.sql:132-139` |
| C4 | `lib/dal/server.ts` no existe → el cliente server es `src/lib/supabase/server.ts`; los DAL viven en `src/lib/dal/*.ts`; las Server Actions en `src/app/actions/*.ts` | `src/lib/`, `src/app/actions/` |
| C5 | No existe `app/(dashboard)` → la UI vive en `src/app/dashboard/` | `src/app/dashboard/` |
| C6 | `generar_rotacion` era `returns void` con INSERT puro → se divide en `previsualizar_rotacion()` (solo computa, retorna filas) y `confirmar_rotacion()` (valida solapamiento y persiste) | spec §3.11 |
| C7 | Faltaban `GRANT` a `authenticated` y políticas explícitas de UPDATE/DELETE → se añaden grants y políticas por tabla | patrón `00010:115-117` |
| C8 | `ciclos_rotacion` sin estado → se añade `estado` (`activo`/`cerrado`) para impedir doble generación | diseño del módulo |
| C9 | Convención de migraciones: `NNN_descripcion.sql`, no timestamps | `supabase/migrations/` |

Las reglas de negocio que NO cambian (conservadas del spec original): RN-G01 (exclusión de solape con `btree_gist`), RN-G02 (reemplazo puntual por `grupo_id`+`fecha`), RN-G03 (asistencia solo si el alumno estaba activo en esa fecha).

---

## 1. Objetivo del módulo

Permitir que un **Coordinador de Programa** organice a sus alumnos matriculados en **grupos fijos**, asigne **tutores rotativos** a esos grupos por periodos de tiempo (ej. 4 semanas), gestione **reemplazos puntuales** cuando un tutor titular no pueda asistir a una sesión específica, y que los **tutores** registren la **asistencia** de cada alumno en cada sesión de clase.

Debe cumplir con los principios ya establecidos en Architecture.md y en el esquema real del repositorio: RLS-first (la base de datos es la última línea de defensa), estados explícitos en vez de nulls silenciosos, re-chequeo de rol en cada Server Action/RPC, escritura de `audit_log` en la misma transacción, y autorización por contexto activo (`memberships`/`active_context`).

---

## 2. Contexto de negocio (leer antes de implementar)

- **RN-P01**: todo grupo, alumno, tutor y sesión pertenece a exactamente un programa (`Nueva Generación`, `Recién Convertido`, `Discipulado`) y una sede.
- **RN-P02**: el `coordinador_programa` es el dueño administrativo de su programa/sede — único rol que crea grupos, asigna tutores y autoriza reemplazos.
- **RN-P03**: el tutor hereda acceso a los alumnos **por grupo, no por alumno individual**, y lo pierde automáticamente si el alumno sale del grupo o si su periodo de asignación termina.
- **S-A02**: un tutor pertenece a un solo programa. La rotación descrita aquí ocurre **entre grupos del mismo programa/sede**, no entre programas distintos.

**Regla nueva de este módulo (RN-G01)**: un grupo nunca puede tener dos tutores "vigentes" al mismo tiempo. La vigencia se determina por rango de fechas, reforzado con una restricción de exclusión en PostgreSQL (no solo validación en aplicación).

**Regla nueva (RN-G02)**: un reemplazo puntual autoriza a un tutor suplente a dictar y marcar asistencia de **una sola sesión** (un `grupo_id` + `fecha`), sin alterar la rotación planificada vigente.

**Regla nueva (RN-G03)**: la asistencia de un alumno en una sesión solo puede ser registrada si el alumno estaba activo en ese grupo en la fecha de la sesión (`fecha_ingreso <= fecha_sesion <= fecha_salida o sin fecha_salida`).

**Adaptación al estado real del repo**: en el esquema actual los "alumnos matriculados" son `solicitudes` con `estado = 'confirmado'` (`00010`, vistas de `00014`). Este módulo materializa una tabla `alumnos` (ver §3.2) a partir de las solicitudes confirmadas, de modo que el módulo no depende de los estados idealizados de Fase 1 (`matriculado`, etc.) que aún no existen.

---

## 3. Modelo de datos

Crear estas migraciones en `supabase/migrations/`, siguiendo la convención del repo (`NNN_descripcion.sql`, continuando desde `00018`). **El orden importa por dependencias entre objetos**: la función `grupo_en_mi_alcance` (3.3) referencia la tabla `grupos` (3.4), por lo que debe ir en un archivo posterior.

Orden sugerido:
1. `00019_alumnos_materializacion.sql` — §3.2 (`alumnos` + trigger) y §3.3 sin la función que depende de `grupos` (`sede_programas` + `sedes_de_mi_programa`).
2. `00020_grupos_rotacion.sql` — §3.4 a §3.11 (tablas `grupos`, `grupo_alumnos`, `grupo_tutor_asignaciones`, `ciclos_rotacion`, `ciclo_rotacion_tutores`, `reemplazos_tutor`, `sesiones_clase`, `asistencias`, y funciones `grupo_en_mi_alcance`, `reemplazo_valido`, `tutor_autorizado_para_sesion`, `previsualizar_rotacion`, `confirmar_rotacion`).
3. `00021_rls_grants_grupos.sql` — §4 y §4.1 (RLS + grants).

(o menos archivos, siempre que cada uno sea aplicable de forma independiente y respete ese orden).

### 3.1 Extensión requerida

```sql
create extension if not exists btree_gist;
```

### 3.2 Tabla `alumnos` (nueva — materialización de solicitudes confirmadas)

La entidad `alumno` no existía; se crea como snapshot de la `solicitudes` confirmada. El llenado es **automático vía trigger** sobre `cambiar_estado_solicitud` (cubre alta normal y cargue masivo, que también pasan por el RPC `registrar_solicitud`; ver `src/app/actions/cargue-masivo.ts`).

```sql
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
```

### 3.3 Tabla `sede_programas` + helpers de alcance (corrección C3)

Resuelve el gap de gobernanza: las membresías `COORDINADOR_PROGRAMA` no llevan `sede_id` (`00016_users_module_update.sql:78-81`), y `usuario_sedes_ids()` devuelve **todas** las sedes activas para ese rol (`00010:132-139`). Con el junction, el módulo conoce las sedes donde se ofrece un programa.

```sql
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

-- Alcance de un grupo para el usuario actual (lectura transversal del módulo)
create or replace function public.grupo_en_mi_alcance(p_grupo_id uuid)
returns boolean
language plpgsql
stable security definer
set search_path to ''
as $$
declare
  v_role public.user_role := public.user_role();
  v_g public.grupos%rowtype;  -- la tabla grupos se crea en 3.4; ejecutar esta función DESPUÉS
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

grant execute on function public.sedes_de_mi_programa() to authenticated;
grant execute on function public.grupo_en_mi_alcance(uuid) to authenticated;
```

### 3.4 Tabla `grupos`

```sql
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
```

### 3.5 Tabla `grupo_alumnos` (membresía histórica)

```sql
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
```

### 3.6 Tabla `grupo_tutor_asignaciones` (rotación planificada)

```sql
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
```

### 3.7 Tablas de configuración del ciclo de rotación

```sql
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
```

### 3.8 Tabla `reemplazos_tutor` (excepción puntual) + validación

```sql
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

-- Valida que el titular sea la asignación vigente, el suplente sea TUTOR_GRUPO
-- activo y que el grupo esté en el alcance del actor.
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
```

### 3.9 Tabla `sesiones_clase`

```sql
create table public.sesiones_clase (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos (id),
  fecha date not null,
  tutor_id uuid not null references public.perfiles (id),
  creado_por uuid not null references public.perfiles (id),
  created_at timestamptz not null default now(),
  unique (grupo_id, fecha)
);
```

### 3.10 Tabla `asistencias`

```sql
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
```

### 3.11 Funciones de resolución de autorización y de generación de rotación

```sql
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
-- Reemplaza el "modo dry-run" que no existía en la función original.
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
```

**Nota coprimalidad (conservada y precisada)**: la fórmula `(periodo * num_grupos + i) % num_tutores` arma un calendario donde, si `gcd(num_tutores, num_grupos) = 1`, en `num_tutores` periodos **cada tutor pasa una vez por cada grupo**. Si `gcd > 1` (ej. 4 grupos y 8 tutores, `gcd = 4`), el ciclo se repite antes de cubrir todos: cada tutor pasa por todos los grupos en `num_tutores / gcd` periodos, pero **cada grupo solo ve `num_grupos / gcd` tutores distintos** — informa al coordinador con ambos números y sugiere ajustar el número de tutores a un valor coprimo con el número de grupos. No bloquees la generación, pero muestra la advertencia de forma visible (ver §6).

---

## 4. Políticas RLS

Todas las tablas nuevas deben tener RLS habilitado y políticas por tabla. El patrón es el del repo: comparar `public.user_role()` (contexto activo, `00017`) contra el enum en mayúsculas y aplicar alcance con `ctx_programa_id()`, `sedes_de_mi_programa()`, `usuario_sedes_ids()`. **No existe `authorize()` ni `superadmin`; no los inventes.**

> Nota de implementación: `public.grupo_en_mi_alcance(...)` lee la tabla `grupos` y por eso **no sirve en `WITH CHECK` de INSERT sobre `grupos`** (la fila nueva aún no es visible). En los INSERT de `grupos` se usa la expresión inline con las funciones de contexto que no leen la tabla.

```sql
-- ============ tabla grupos ============
alter table public.grupos enable row level security;

create policy grupos_select on public.grupos
  for select to authenticated
  using (public.grupo_en_mi_alcance(id));

create policy grupos_insert on public.grupos
  for insert to authenticated
  with check (
    public.user_role() = 'COORDINADOR_GENERAL'
    or (public.user_role() = 'COORDINADOR_PROGRAMA'
        and programa_id = public.ctx_programa_id()
        and sede_id = any (public.sedes_de_mi_programa()))
  );

create policy grupos_update on public.grupos
  for update to authenticated
  using (public.grupo_en_mi_alcance(id))
  with check (public.grupo_en_mi_alcance(id));

-- ============ tabla grupo_alumnos ============
alter table public.grupo_alumnos enable row level security;

-- Lectura: coordinador con alcance del grupo, o tutor asignado/suplente (heredan acceso por grupo, RN-P03)
create policy ga_select on public.grupo_alumnos
  for select to authenticated
  using (
    public.grupo_en_mi_alcance(grupo_id)
    or (public.user_role() = 'TUTOR_GRUPO' and exists (
          select 1 from public.grupo_tutor_asignaciones a
          where a.grupo_id = grupo_alumnos.grupo_id and a.tutor_id = auth.uid()))
    or (public.user_role() = 'TUTOR_GRUPO' and exists (
          select 1 from public.reemplazos_tutor r
          where r.grupo_id = grupo_alumnos.grupo_id and r.tutor_suplente_id = auth.uid()))
  );

create policy ga_insert on public.grupo_alumnos
  for insert to authenticated
  with check (
    public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA')
    and public.grupo_en_mi_alcance(grupo_id)
  );

-- Retirar alumno = UPDATE de fecha_salida (nunca DELETE)
create policy ga_update on public.grupo_alumnos
  for update to authenticated
  using (public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA')
         and public.grupo_en_mi_alcance(grupo_id))
  with check (public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA')
              and public.grupo_en_mi_alcance(grupo_id));

-- ============ tabla grupo_tutor_asignaciones ============
alter table public.grupo_tutor_asignaciones enable row level security;

create policy gta_select on public.grupo_tutor_asignaciones
  for select to authenticated
  using (tutor_id = auth.uid() or public.grupo_en_mi_alcance(grupo_id));

create policy gta_insert on public.grupo_tutor_asignaciones
  for insert to authenticated
  with check (
    public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA')
    and public.grupo_en_mi_alcance(grupo_id)
  );

-- ============ tabla ciclos_rotacion / ciclo_rotacion_tutores ============
alter table public.ciclos_rotacion enable row level security;
alter table public.ciclo_rotacion_tutores enable row level security;

create policy ciclos_select on public.ciclos_rotacion
  for select to authenticated
  using (public.user_role() = 'COORDINADOR_GENERAL'
         or (public.user_role() = 'COORDINADOR_PROGRAMA'
             and programa_id = public.ctx_programa_id()));

create policy ciclos_insert on public.ciclos_rotacion
  for insert to authenticated
  with check (public.user_role() = 'COORDINADOR_GENERAL'
              or (public.user_role() = 'COORDINADOR_PROGRAMA'
                  and programa_id = public.ctx_programa_id()));

create policy crt_select on public.ciclo_rotacion_tutores
  for select to authenticated
  using (exists (select 1 from public.ciclos_rotacion c
                 where c.id = ciclo_rotacion_tutores.ciclo_id
                   and (public.user_role() = 'COORDINADOR_GENERAL'
                        or (public.user_role() = 'COORDINADOR_PROGRAMA'
                            and c.programa_id = public.ctx_programa_id()))));

create policy crt_insert on public.ciclo_rotacion_tutores
  for insert to authenticated
  with check (exists (select 1 from public.ciclos_rotacion c
                      where c.id = ciclo_rotacion_tutores.ciclo_id
                        and (public.user_role() = 'COORDINADOR_GENERAL'
                             or (public.user_role() = 'COORDINADOR_PROGRAMA'
                                 and c.programa_id = public.ctx_programa_id()))));

-- ============ tabla reemplazos_tutor ============
alter table public.reemplazos_tutor enable row level security;

create policy reemplazos_select on public.reemplazos_tutor
  for select to authenticated
  using (tutor_suplente_id = auth.uid() or tutor_titular_id = auth.uid()
         or public.grupo_en_mi_alcance(grupo_id));

create policy reemplazos_insert on public.reemplazos_tutor
  for insert to authenticated
  with check (
    public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA')
    and public.reemplazo_valido(grupo_id, fecha, tutor_titular_id, tutor_suplente_id)
  );

-- ============ tabla sesiones_clase ============
alter table public.sesiones_clase enable row level security;

-- RN-G02 / autorización: solo puede crear una sesión quien es el tutor
-- autorizado (titular o suplente del reemplazo) para ese grupo/fecha.
create policy sesiones_insert on public.sesiones_clase
  for insert to authenticated
  with check (
    tutor_id = auth.uid()
    and tutor_id = public.tutor_autorizado_para_sesion(grupo_id, fecha)
  );

create policy sesiones_select on public.sesiones_clase
  for select to authenticated
  using (tutor_id = auth.uid() or public.grupo_en_mi_alcance(grupo_id));

-- ============ tabla asistencias ============
alter table public.asistencias enable row level security;

-- RN-G03: solo el tutor de la sesión y solo alumnos activos en esa fecha.
create policy asistencias_insert on public.asistencias
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.sesiones_clase s
      join public.grupo_alumnos ga
        on ga.grupo_id = s.grupo_id and ga.alumno_id = asistencias.alumno_id
      where s.id = asistencias.sesion_id
        and s.tutor_id = auth.uid()
        and s.fecha between ga.fecha_ingreso and coalesce(ga.fecha_salida, s.fecha)
    )
  );

create policy asistencias_select on public.asistencias
  for select to authenticated
  using (
    exists (select 1 from public.sesiones_clase s
            where s.id = asistencias.sesion_id and s.tutor_id = auth.uid())
    or public.grupo_en_mi_alcance((select s.grupo_id from public.sesiones_clase s
                                   where s.id = asistencias.sesion_id))
  );

-- ============ tabla alumnos ============
alter table public.alumnos enable row level security;

create policy alumnos_select on public.alumnos
  for select to authenticated
  using (
    public.user_role() = 'COORDINADOR_GENERAL'
    or (public.user_role() = 'COORDINADOR_PROGRAMA'
        and sede_id = any (public.sedes_de_mi_programa()))
    or (public.user_role() in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS')
        and sede_id = any (public.usuario_sedes_ids()))
  );

-- ============ tabla sede_programas (junction admin) ============
alter table public.sede_programas enable row level security;

create policy sp_select on public.sede_programas
  for select to authenticated using (true);

create policy sp_admin on public.sede_programas
  for all to authenticated
  using (public.user_role() = 'COORDINADOR_GENERAL')
  with check (public.user_role() = 'COORDINADOR_GENERAL');
```

### 4.1 Grants (obligatorio, patrón del repo — sin esto RLS no aplica porque `authenticated` no tiene permiso de tabla)

```sql
revoke all on table
  public.alumnos, public.sede_programas, public.grupos, public.grupo_alumnos,
  public.grupo_tutor_asignaciones, public.ciclos_rotacion,
  public.ciclo_rotacion_tutores, public.reemplazos_tutor,
  public.sesiones_clase, public.asistencias
from anon, public;

grant select on public.alumnos to authenticated;
grant select, insert, delete on public.sede_programas to authenticated;  -- delete solo para COORDINADOR_GENERAL (policy sp_admin)
grant select, insert, update on public.grupos to authenticated;
grant select, insert, update on public.grupo_alumnos to authenticated;
grant select, insert on public.grupo_tutor_asignaciones to authenticated;
grant select, insert, update on public.ciclos_rotacion to authenticated; -- update para cerrar ciclo
grant select, insert on public.ciclo_rotacion_tutores to authenticated;
grant select, insert on public.reemplazos_tutor to authenticated;
grant select, insert on public.sesiones_clase to authenticated;
grant select, insert, update on public.asistencias to authenticated;

-- Funciones y helpers
grant execute on function public.registrar_alumno_desde_solicitud() to authenticated;
grant execute on function public.reemplazo_valido(uuid, date, uuid, uuid) to authenticated;
grant execute on function public.tutor_autorizado_para_sesion(uuid, date) to authenticated;
grant execute on function public.previsualizar_rotacion(uuid, uuid[], int) to authenticated;
grant execute on function public.confirmar_rotacion(uuid, uuid[], int, inet, text) to authenticated;
```

---

## 5. Server Actions y RPCs requeridas

Siguiendo la convención real del repo: esquemas Zod en `src/lib/validation/` (crear el directorio), acceso a datos en `src/lib/dal/grupos.ts`, Server Actions en `src/app/actions/grupos.ts`, cliente server `src/lib/supabase/server.ts` (**nunca** `src/lib/supabase/admin.ts` salvo justificación explícita). Cada acción debe:

- Validar payload con Zod.
- Re-chequear rol y alcance en servidor (no confiar en la UI ni solo en RLS).
- Escribir en `audit_log` dentro de la misma transacción cuando mute datos (usar `public.log_audit`, patrón `00005`/`00017`).
- Para las mutaciones complejas (confirmación de rotación), llamar a los RPCs `SECURITY DEFINER` creados en §3.11 (patrón `cambiar_estado_solicitud`, `00010`).

| Acción | Quién la ejecuta | Qué hace |
|---|---|---|
| `crearGrupoAction` | coordinador_programa (verify role en servidor) | INSERT en `grupos` con `grupos_insert` de RLS; `log_audit('GRUPO_CREADO', 'grupos', id)` |
| `asignarAlumnoAGrupoAction` | coordinador_programa | INSERT en `grupo_alumnos` (fecha_ingreso) validando: alumno sin membresía activa previa + `grupos.estado = 'activo'`; `log_audit` |
| `retirarAlumnoDeGrupoAction` | coordinador_programa | UPDATE `fecha_salida = current_date`, nunca DELETE; `log_audit` |
| `crearCicloRotacionAction` | coordinador_programa | INSERT `ciclos_rotacion` (estado `activo`) + `ciclo_rotacion_tutores` con el orden de N tutores; `log_audit` |
| `previsualizarRotacionAction` | coordinador_programa | RPC `previsualizar_rotacion(p_ciclo_id, p_grupos, p_num_periodos)` — sin mutar nada; muestra tabla propuesta |
| `confirmarRotacionAction` | coordinador_programa | RPC `confirmar_rotacion(...)` (valida solapamiento y persiste; cierra el ciclo); manejar errores `no_solape`, `ciclo no encontrado`; `log_audit` interno del RPC |
| `registrarReemplazoAction` | coordinador_programa | INSERT en `reemplazos_tutor` (motivo obligatorio; valida titular vigente y suplente `TUTOR_GRUPO` vía policy `reemplazos_insert`); `log_audit` |
| `abrirSesionDelDiaAction` | tutor (titular o suplente autorizado) | Busca `sesiones_clase` de hoy para su grupo; si no existe, INSERT (idempotente por `unique(grupo_id, fecha)`); usa `tutor_autorizado_para_sesion` para resolver quién es el tutor |
| `marcarAsistenciaAction` | tutor autorizado de esa sesión | Recibe `{sesion_id, asistencias: [{alumno_id, estado, observacion}]}`; upsert en `asistencias` por `(sesion_id, alumno_id)` |
| `cerrarGrupoAction` | coordinador_programa | UPDATE `grupos.estado = 'cerrado'` — no borra histórico; `log_audit` |

**Importante**: `previsualizarRotacionAction` es paso obligatorio previo a `confirmarRotacionAction` — el coordinador debe ver y ajustar la propuesta antes de comprometerla. La previsualización corre con `previsualizar_rotacion()` que NO inserta (evita el problema del "dry-run" inexistente de la versión previa del spec; no reimplementes la fórmula en TS — consume el RPC, es la única fuente de verdad).

---

## 6. UI / Dashboard

Todas las rutas bajo `src/app/dashboard/` (no existe `(dashboard)` como route group).

### Vista del Coordinador de Programa (`src/app/dashboard/grupos/`)
- Listado de grupos de su programa/sede con conteo de alumnos activos.
- Detalle de grupo: tabla de alumnos (agregar/retirar), línea de tiempo de asignaciones de tutor (pasadas y vigente), botón "Registrar reemplazo puntual".
- Pantalla "Configurar rotación": selecciona los N tutores en orden (N parametrizado — no fijes 8), define duración de periodo, genera **previsualización** en tabla antes de confirmar.
- Alerta visual cuando `gcd(num_tutores, num_grupos) > 1`, mostrando el número real de periodos para cobertura total de tutores (`num_tutores / gcd`) y los tutores distintos que verá cada grupo (`num_grupos / gcd`) — ver nota de §3.11.
- Administración de `sede_programas` (junction): solo `COORDINADOR_GENERAL`, en `src/app/dashboard/configuracion/`.

### Vista del Tutor (`src/app/dashboard/mis-grupos/`)
- "Mis grupos actuales" — asignaciones vigentes en `grupo_tutor_asignaciones` (tutor_id = auth.uid(), hoy dentro del rango) **más** grupos donde es suplente de `reemplazos_tutor` para hoy.
- Pantalla de asistencia del día: lista de alumnos activos del grupo (fuente: `grupo_alumnos` filtrada por fecha, RN-G03), marcar `presente / ausente / tarde / justificado` por alumno, guardar.
- Histórico de sesiones dictadas (solo lectura).

Usar Server Components + Suspense para las listas, Server Actions para las mutaciones, `useOptimistic` en el marcado de asistencia para que se sienta instantáneo (patrón de `useOptimistic` ya usado en el dashboard).

Nota de zona horaria (S-14): timestamps en UTC en DB; la "fecha de hoy" de la sesión se calcula en la zona local de la sede, no con `current_date` del servidor.

---

## 7. Testing (obligatorio, gate de CI — mismo patrón que ADR-13)

**Infraestructura actual**: el repo usa **Vitest** (`package.json:10`) con tests unitarios (`src/lib/csv-parser.test.ts`). **No existe pgTAP ni un harness de tests RLS** — el plan incluye crearlo mínimo (script Vitest/node que se conecta a Supabase local con roles reales, siguiendo ADR-13). Documentarlo como parte de este módulo si hace falta.

- **Tests de la función `previsualizar_rotacion`**: 
  - 8 tutores × 3 grupos (`gcd = 1`): en 8 periodos cada tutor aparece en cada grupo **exactamente una vez** (cobertura completa; 8×3 = 24 asignaciones, cada tutor 3 veces). Verificar contra la tabla retornada por el RPC.
  - 4 tutores × 8 grupos (`gcd = 4`): corroborar la advertencia (cada grupo ve `8/4 = 2` tutores distintos).
- **Test de idempotencia de `abrirSesionDelDiaAction`**: llamarla dos veces el mismo día no crea dos sesiones (respeto de `unique(grupo_id, fecha)`).
- **Tests RLS con roles reales** contra Supabase local:
  - Un tutor sin asignación vigente ni reemplazo no puede insertar en `sesiones_clase` para ese grupo/fecha.
  - Un tutor pierde acceso **automáticamente** el día después de que termine su `fecha_fin` (por política + por `tutor_autorizado_para_sesion`).
  - No se puede marcar asistencia de un alumno cuya `fecha_salida` es anterior a la fecha de la sesión (RN-G03).
  - El constraint `no_solape_tutor` rechaza un insert que se solape con una asignación existente.
  - El RPC `confirmar_rotacion` rechaza con `no_solape` si ya existen asignaciones en el rango.
  - Un `COORDINADOR_PROGRAMA` **no** ve grupos de un programa distinto al de su contexto (regresión de C3/`sedes_de_mi_programa`).
- **Sincronía de datos**: al confirmar una solicitud, la fila en `alumnos` existe (test del trigger 3.2); re-confirmar por actualización no duplica.

---

## 8. Explícitamente fuera de alcance de este módulo

- Formulario psicosocial y perfil psicosocial (Fase 3, Business.md).
- Notificaciones automáticas de cambio de tutor o reemplazo (el módulo `notificaciones` aún no existe en el repo; si se requiere, se apoya en el patrón de emails Edge Functions + Resend de la Fase 1, pero no se implementa aquí).
- Portal de autoservicio para alumnos/acudientes (Fase 4).
- Dashboard analítico de asistencia agregada por sede/país (se puede construir después sobre estas tablas, no es parte de este módulo).
- Admin del catálogo de `programas`/`sedes` (ya existe en `src/app/dashboard/catalogos/`); solo se añade el junction `sede_programas`.

---

## 9. Entregables esperados

1. Migraciones SQL en `supabase/migrations/` siguiendo la convención `NNN_descripcion.sql` a partir de `00019` (en el orden de la sección 3; la función `grupo_en_mi_alcance` se crea **después** de `grupos`).
2. Módulo de datos y reglas en `src/lib/dal/grupos.ts`, schemas Zod en `src/lib/validation/`, Server Actions en `src/app/actions/grupos.ts`.
3. Componentes UI descritos en la sección 6 (`src/app/dashboard/grupos/`, `src/app/dashboard/mis-grupos/`).
4. Tests Vitest (unidades + matemática de rotación vía RPC contra Supabase local) + harness mínimo de tests RLS con roles reales (ADR-13).
5. Helpers de alcance expuestos como RPCs SQL (`sedes_de_mi_programa`, `grupo_en_mi_alcance`, `tutor_autorizado_para_sesion`) — no duplicar en `src/lib/auth.ts`; consumirlos vía `supabase.rpc`.

Al finalizar, comentar en el PR qué reglas de negocio (RN-G01, RN-G02, RN-G03) quedaron cubiertas por qué test específico, siguiendo la convención de trazabilidad regla→test que ya usa el proyecto.