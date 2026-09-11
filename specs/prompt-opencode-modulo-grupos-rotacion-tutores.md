# Prompt para OpenCode: Módulo de Grupos, Rotación de Tutores y Asistencia

> **Fase**: Fase 2 — Gestión Pedagógica y Grupos (extiende Business.md, aún no está en el catálogo Features.md F01–F17 de Fase 1).
> **Prerrequisitos**: F01–F04 (Application Shell, Autenticación, Catálogo Territorial, Audit Log) ya deben estar implementados y desplegados. Este módulo reutiliza ese cimiento — no lo reemplaza.
> **Stack**: Next.js 16 App Router, TypeScript 5.x, Supabase (PostgreSQL + RLS + Auth), Tailwind CSS 4, shadcn/ui, Zod, react-hook-form.

---

## 1. Objetivo del módulo

Permitir que un **Coordinador de Programa** organice a sus alumnos matriculados en **grupos fijos**, asigne **tutores rotativos** a esos grupos por periodos de tiempo (ej. 4 semanas), gestione **reemplazos puntuales** cuando un tutor titular no pueda asistir a una sesión específica, y que los **tutores** registren la **asistencia** de cada alumno en cada sesión de clase.

Debe cumplir con los principios ya establecidos en Architecture.md: RLS-first (la base de datos es la última línea de defensa), estados explícitos en vez de nulls silenciosos, re-chequeo de rol en cada Server Action, y trazabilidad completa vía `audit_log`.

---

## 2. Contexto de negocio (leer antes de implementar)

- **RN-P01**: todo grupo, alumno, tutor y sesión pertenece a exactamente un programa (`Nueva Generación`, `Recién Convertido`, `Discipulado`) y una sede.
- **RN-P02**: el `coordinador_programa` es el dueño administrativo de su programa/sede — único rol que crea grupos, asigna tutores y autoriza reemplazos.
- **RN-P03**: el tutor hereda acceso a los alumnos **por grupo, no por alumno individual**, y lo pierde automáticamente si el alumno sale del grupo o si su periodo de asignación termina.
- **S-A02**: un tutor pertenece a un solo programa. La rotación descrita aquí ocurre **entre grupos del mismo programa/sede**, no entre programas distintos.

**Regla nueva de este módulo (RN-G01)**: un grupo nunca puede tener dos tutores "vigentes" al mismo tiempo. La vigencia se determina por rango de fechas, reforzado con una restricción de exclusión en PostgreSQL (no solo validación en aplicación).

**Regla nueva (RN-G02)**: un reemplazo puntual autoriza a un tutor suplente a dictar y marcar asistencia de **una sola sesión** (un `grupo_id` + `fecha`), sin alterar la rotación planificada vigente.

**Regla nueva (RN-G03)**: la asistencia de un alumno en una sesión solo puede ser registrada si el alumno estaba activo en ese grupo en la fecha de la sesión (`fecha_ingreso <= fecha_sesion <= fecha_salida o sin fecha_salida`).

---

## 3. Modelo de datos

Crear estas migraciones en `supabase/migrations/`, en este orden (cada una es un archivo separado con timestamp):

### 3.1 Extensión requerida

```sql
create extension if not exists btree_gist;
```

### 3.2 Tabla `grupos`

```sql
create table grupos (
  id uuid primary key default gen_random_uuid(),
  programa_id uuid not null references programas(id),
  sede_id uuid not null references sedes(id),
  nombre text not null,
  estado text not null default 'activo' check (estado in ('activo', 'cerrado')),
  creado_por uuid not null references usuarios(id),
  created_at timestamptz not null default now()
);
```

### 3.3 Tabla `grupo_alumnos` (membresía histórica)

```sql
create table grupo_alumnos (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references grupos(id),
  alumno_id uuid not null references alumnos(id),
  fecha_ingreso date not null default current_date,
  fecha_salida date,
  registrado_por uuid not null references usuarios(id),
  created_at timestamptz not null default now()
);

-- Un alumno no puede tener dos membresías activas simultáneas (fecha_salida is null)
-- en grupos del mismo programa (S-A01: un alumno pertenece a un programa a la vez)
create unique index una_membresia_activa_por_alumno
  on grupo_alumnos (alumno_id)
  where fecha_salida is null;
```

### 3.4 Tabla `grupo_tutor_asignaciones` (rotación planificada)

```sql
create table grupo_tutor_asignaciones (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references grupos(id),
  tutor_id uuid not null references usuarios(id),
  fecha_inicio date not null,
  fecha_fin date,
  motivo text not null default 'rotacion_programada'
    check (motivo in ('rotacion_programada', 'reemplazo_extendido', 'otro')),
  asignado_por uuid not null references usuarios(id),
  created_at timestamptz not null default now()
);

-- RN-G01: no puede haber dos tutores vigentes al mismo tiempo en el mismo grupo
alter table grupo_tutor_asignaciones
  add constraint no_solape_tutor
  exclude using gist (
    grupo_id with =,
    daterange(fecha_inicio, coalesce(fecha_fin, 'infinity'::date), '[]') with &&
  );
```

### 3.5 Tablas de configuración del ciclo de rotación

```sql
create table ciclos_rotacion (
  id uuid primary key default gen_random_uuid(),
  programa_id uuid not null references programas(id),
  duracion_semanas int not null default 4 check (duracion_semanas > 0),
  fecha_inicio_ciclo date not null,
  creado_por uuid not null references usuarios(id),
  created_at timestamptz not null default now()
);

create table ciclo_rotacion_tutores (
  ciclo_id uuid not null references ciclos_rotacion(id),
  tutor_id uuid not null references usuarios(id),
  orden int not null,
  primary key (ciclo_id, tutor_id),
  unique (ciclo_id, orden)
);
```

### 3.6 Tabla `reemplazos_tutor` (excepción puntual)

```sql
create table reemplazos_tutor (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references grupos(id),
  fecha date not null,
  tutor_titular_id uuid not null references usuarios(id),
  tutor_suplente_id uuid not null references usuarios(id),
  motivo text not null check (motivo in ('incapacidad', 'permiso', 'otro')),
  autorizado_por uuid not null references usuarios(id),
  created_at timestamptz not null default now(),
  unique (grupo_id, fecha)
);
```

### 3.7 Función de resolución de autorización

```sql
create or replace function tutor_autorizado_para_sesion(p_grupo_id uuid, p_fecha date)
returns uuid language sql stable as $$
  select coalesce(
    (select tutor_suplente_id from reemplazos_tutor
     where grupo_id = p_grupo_id and fecha = p_fecha),
    (select tutor_id from grupo_tutor_asignaciones
     where grupo_id = p_grupo_id
       and p_fecha between fecha_inicio and coalesce(fecha_fin, p_fecha))
  );
$$;
```

### 3.8 Tabla `sesiones_clase`

```sql
create table sesiones_clase (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references grupos(id),
  fecha date not null,
  tutor_id uuid not null references usuarios(id),
  creado_por uuid not null references usuarios(id),
  created_at timestamptz not null default now(),
  unique (grupo_id, fecha)
);
```

### 3.9 Tabla `asistencias`

```sql
create table asistencias (
  id uuid primary key default gen_random_uuid(),
  sesion_id uuid not null references sesiones_clase(id),
  alumno_id uuid not null references alumnos(id),
  estado text not null check (estado in ('presente', 'ausente', 'tarde', 'justificado')),
  observacion text,
  registrado_por uuid not null references usuarios(id),
  created_at timestamptz not null default now(),
  unique (sesion_id, alumno_id)
);
```

### 3.10 Función de generación de rotación (round-robin coprimo)

```sql
create or replace function generar_rotacion(
  p_ciclo_id uuid,
  p_grupos uuid[],
  p_num_periodos int
) returns void language plpgsql as $$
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
    from ciclos_rotacion where id = p_ciclo_id;

  select array_agg(tutor_id order by orden) into v_tutores
    from ciclo_rotacion_tutores where ciclo_id = p_ciclo_id;
  v_num_tutores := array_length(v_tutores, 1);

  if v_num_tutores is null or v_num_tutores = 0 then
    raise exception 'El ciclo % no tiene tutores asignados', p_ciclo_id;
  end if;

  for v_periodo in 0..p_num_periodos - 1 loop
    for v_i in 0..v_num_grupos - 1 loop
      v_pos := (v_periodo * v_num_grupos + v_i) % v_num_tutores;
      insert into grupo_tutor_asignaciones
        (grupo_id, tutor_id, fecha_inicio, fecha_fin, motivo, asignado_por)
      values (
        p_grupos[v_i + 1],
        v_tutores[v_pos + 1],
        v_fecha_inicio + (v_periodo * v_semanas) * interval '1 week',
        v_fecha_inicio + ((v_periodo + 1) * v_semanas) * interval '1 week' - interval '1 day',
        'rotacion_programada',
        (select creado_por from ciclos_rotacion where id = p_ciclo_id)
      );
    end loop;
  end loop;
end;
$$;
```

**Nota para OpenCode**: si `v_num_tutores` no es coprimo con `v_num_grupos` (ej. 4 grupos y 8 tutores, que comparten factor 4), el ciclo se repite antes de que todos pasen por todos los grupos. Antes de generar, valida en la Server Action que `gcd(num_tutores, num_grupos) = 1` y si no lo es, muestra advertencia al coordinador con el número real de periodos necesarios (no bloquees, pero informa).

---

## 4. Políticas RLS

Todas las tablas anteriores deben tener RLS habilitado (`alter table ... enable row level security`). Sigue el patrón `authorize()` que ya existe en el proyecto (custom claims del JWT con rol + sedes/programas asignados).

```sql
-- grupos: coordinador_programa gestiona los de su programa/sede; superadmin/coordinador_general todo
create policy grupos_select on grupos for select using (
  authorize('coordinador_general') or authorize('superadmin')
  or (authorize('coordinador_programa') and programa_id = any(current_user_programas()) and sede_id = any(current_user_sedes()))
);

create policy grupos_insert on grupos for insert with check (
  authorize('coordinador_general') or authorize('superadmin')
  or (authorize('coordinador_programa') and programa_id = any(current_user_programas()) and sede_id = any(current_user_sedes()))
);

-- grupo_tutor_asignaciones: coordinador_programa asigna; el tutor solo LEE sus propias asignaciones
create policy asignaciones_tutor_lee_las_suyas on grupo_tutor_asignaciones for select using (
  tutor_id = auth.uid() or authorize('coordinador_programa') or authorize('coordinador_general') or authorize('superadmin')
);

create policy asignaciones_solo_coordinador_escribe on grupo_tutor_asignaciones for insert with check (
  authorize('coordinador_programa') or authorize('coordinador_general') or authorize('superadmin')
);

-- reemplazos_tutor: solo coordinador_programa inserta
create policy reemplazos_solo_coordinador_inserta on reemplazos_tutor for insert with check (
  authorize('coordinador_programa') or authorize('coordinador_general') or authorize('superadmin')
);

create policy reemplazos_lectura on reemplazos_tutor for select using (
  tutor_suplente_id = auth.uid() or tutor_titular_id = auth.uid()
  or authorize('coordinador_programa') or authorize('coordinador_general') or authorize('superadmin')
);

-- sesiones_clase: el tutor solo puede crear una sesión donde ÉL es quien está autorizado
create policy sesion_tutor_autorizado on sesiones_clase for insert with check (
  tutor_id = auth.uid()
  and tutor_id = tutor_autorizado_para_sesion(grupo_id, fecha)
);

create policy sesion_select on sesiones_clase for select using (
  tutor_id = auth.uid() or authorize('coordinador_programa') or authorize('coordinador_general') or authorize('superadmin')
);

-- asistencias: el tutor solo marca asistencia en sesiones propias, y solo de alumnos activos ese día (RN-G03)
create policy asistencia_insert on asistencias for insert with check (
  exists (
    select 1 from sesiones_clase s
    join grupo_alumnos ga on ga.grupo_id = s.grupo_id and ga.alumno_id = asistencias.alumno_id
    where s.id = asistencias.sesion_id
      and s.tutor_id = auth.uid()
      and s.fecha between ga.fecha_ingreso and coalesce(ga.fecha_salida, s.fecha)
  )
);

create policy asistencia_select on asistencias for select using (
  exists (select 1 from sesiones_clase s where s.id = asistencias.sesion_id and s.tutor_id = auth.uid())
  or authorize('coordinador_programa') or authorize('coordinador_general') or authorize('superadmin')
);
```

Ajusta los nombres de `authorize()`, `current_user_programas()` y `current_user_sedes()` a las funciones reales que ya existan en el proyecto (F02/F03) — no las reinventes si ya están definidas.

---

## 5. Server Actions requeridas

Ubicar en `modules/grupos/actions.ts` (o dividir por archivo si crece). Cada acción debe:
- Validar payload con Zod.
- Re-chequear rol y alcance territorial en servidor (no confiar en la UI ni solo en RLS).
- Escribir en `audit_log` dentro de la misma transacción cuando mute datos.
- Usar el cliente Supabase server (`lib/dal/server.ts`), nunca `admin.ts` salvo justificación explícita.

| Acción | Quién la ejecuta | Qué hace |
|---|---|---|
| `crearGrupo` | coordinador_programa | Crea grupo en su programa/sede |
| `asignarAlumnoAGrupo` | coordinador_programa | Inserta en `grupo_alumnos`, valida que el alumno no tenga membresía activa previa |
| `retirarAlumnoDeGrupo` | coordinador_programa | Marca `fecha_salida`, nunca borra la fila |
| `crearCicloRotacion` | coordinador_programa | Crea `ciclos_rotacion` + `ciclo_rotacion_tutores` con el orden de los 8 tutores |
| `previsualizarRotacion` | coordinador_programa | Llama `generar_rotacion` en modo dry-run (devuelve la tabla propuesta sin insertar) — implementar como query, no mutación |
| `confirmarRotacion` | coordinador_programa | Ejecuta `generar_rotacion` de verdad, escribe audit_log |
| `registrarReemplazo` | coordinador_programa | Inserta en `reemplazos_tutor` con motivo obligatorio |
| `abrirSesionDelDia` | tutor (titular o suplente autorizado) | Obtiene la sesión de hoy para su grupo, o la crea si no existe (idempotente, respeta `unique(grupo_id, fecha)`) |
| `marcarAsistencia` | tutor autorizado de esa sesión | Recibe lista de `{alumno_id, estado, observacion}` y hace upsert en `asistencias` |
| `cerrarGrupo` | coordinador_programa | Cambia `estado` a `cerrado`, no borra histórico |

**Importante**: `previsualizarRotacion` debe existir como paso separado de `confirmarRotacion` — el coordinador tiene que poder ver y ajustar la propuesta antes de comprometerla (ver Business.md, patrón de "decisiones confirmadas explícitamente antes de bloquearse").

---

## 6. UI / Dashboard

### Vista del Coordinador de Programa (`app/(dashboard)/grupos/`)
- Listado de grupos de su programa/sede con conteo de alumnos activos.
- Detalle de grupo: tabla de alumnos (agregar/retirar), línea de tiempo de asignaciones de tutor (pasadas y vigente), botón "Registrar reemplazo puntual".
- Pantalla de "Configurar rotación": selecciona los 8 tutores en orden, define duración de periodo, genera **previsualización** en tabla antes de confirmar.
- Alerta visual si el número de tutores y grupos no son coprimos (ver nota de la sección 3.10).

### Vista del Tutor (`app/(dashboard)/mis-grupos/`)
- "Mis grupos actuales" — filtrado por asignación vigente en `grupo_tutor_asignaciones` **más** reemplazos donde sea suplente hoy.
- Pantalla de asistencia del día: lista de alumnos activos del grupo, marcar `presente / ausente / tarde / justificado` por alumno, guardar.
- Histórico de sesiones dictadas (solo lectura).

Usar Server Components + Suspense para las listas, Server Actions para las mutaciones, `useOptimistic` en el marcado de asistencia para que se sienta instantáneo (patrón ya usado en F10).

---

## 7. Testing (obligatorio, gate de CI — mismo patrón que ADR-13)

- **Tests RLS con roles reales** contra Supabase local:
  - Un tutor sin asignación vigente ni reemplazo no puede insertar en `sesiones_clase` para ese grupo/fecha.
  - Un tutor pierde acceso automáticamente el día después de que termine su `fecha_fin`.
  - No se puede marcar asistencia de un alumno cuya `fecha_salida` es anterior a la fecha de la sesión.
  - El constraint `no_solape_tutor` rechaza un insert que se solape con una asignación existente.
- **Tests de la función `generar_rotacion`**: con 8 tutores y 3 grupos, verificar que cada tutor aparece en cada grupo exactamente una vez en 8 periodos (cobertura completa por coprimalidad).
- **Test de idempotencia** de `abrirSesionDelDia`: llamarla dos veces el mismo día no debe crear dos sesiones (debe respetar el `unique(grupo_id, fecha)`).

---

## 8. Explícitamente fuera de alcance de este módulo

- Formulario psicosocial y perfil psicosocial (Fase 3, Business.md).
- Notificaciones automáticas de cambio de tutor o reemplazo (si se requiere, se apoya en el módulo `notificaciones` ya existente de F17, pero no se implementa aquí).
- Portal de autoservicio para alumnos/acudientes (Fase 4).
- Dashboard analítico de asistencia agregada por sede/país (se puede construir después sobre estas tablas, no es parte de este módulo).

---

## 9. Entregables esperados

1. Migraciones SQL en `supabase/migrations/` (una por tabla/función, en el orden de la sección 3).
2. Módulo `modules/grupos/` con las Server Actions de la sección 5 y sus schemas Zod en `lib/validation/`.
3. Componentes UI descritos en la sección 6.
4. Tests Vitest (unidades de la función de rotación) + Playwright o pgTAP (tests RLS) según el patrón ya usado en el proyecto para F09.
5. Actualización de `lib/auth/` si hace falta exponer `current_user_programas()` / `current_user_sedes()` como helpers reutilizables (verificar primero si ya existen de F02/F03 antes de duplicar).

Al finalizar, comentar en el PR qué reglas de negocio (RN-G01, RN-G02, RN-G03) quedaron cubiertas por qué test específico, siguiendo la convención de trazabilidad regla→test que ya usa el proyecto.
