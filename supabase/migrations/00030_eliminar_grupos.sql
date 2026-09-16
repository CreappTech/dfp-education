-- ============================================================
-- 00030: Eliminación real de grupos (borrado físico en cascada)
--
-- Permite borrar un grupo y TODOS sus datos asociados
-- (grupo_alumnos, grupo_tutor_asignaciones, reemplazos_tutor,
--  sesiones_clase y asistencias).
--
-- Los ON DELETE CASCADE se ejecutan como el dueño de la tabla
-- (bypass de RLS), por lo que solo se otorga permiso/policy de
-- DELETE a grupos; las tablas hijas se limpian automáticamente.
-- ============================================================

-- 1. FK de las tablas hijas de grupos -> ON DELETE CASCADE ------
alter table public.grupo_alumnos
  drop constraint grupo_alumnos_grupo_id_fkey,
  add constraint grupo_alumnos_grupo_id_fkey
    foreign key (grupo_id) references public.grupos (id) on delete cascade;

alter table public.grupo_tutor_asignaciones
  drop constraint grupo_tutor_asignaciones_grupo_id_fkey,
  add constraint grupo_tutor_asignaciones_grupo_id_fkey
    foreign key (grupo_id) references public.grupos (id) on delete cascade;

alter table public.reemplazos_tutor
  drop constraint reemplazos_tutor_grupo_id_fkey,
  add constraint reemplazos_tutor_grupo_id_fkey
    foreign key (grupo_id) references public.grupos (id) on delete cascade;

alter table public.sesiones_clase
  drop constraint sesiones_clase_grupo_id_fkey,
  add constraint sesiones_clase_grupo_id_fkey
    foreign key (grupo_id) references public.grupos (id) on delete cascade;

-- nieto: asistencias -> sesiones_clase
alter table public.asistencias
  drop constraint asistencias_sesion_id_fkey,
  add constraint asistencias_sesion_id_fkey
    foreign key (sesion_id) references public.sesiones_clase (id) on delete cascade;

-- 2. RLS: política de DELETE solo para coordinadores --------------
-- (user_role() mapea SUPER_ADMIN -> COORDINADOR_GENERAL)
create policy grupos_delete on public.grupos
  for delete to authenticated
  using (
    public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA')
    and public.grupo_en_mi_alcance(id)
  );

-- 3. Grant de DELETE ----------------------------------------------
grant delete on public.grupos to authenticated;

-- 4. Auditoría de la migración -------------------------------------
select public.log_audit('migration.00030', 'schema', NULL, NULL, 'eliminar_grupos');