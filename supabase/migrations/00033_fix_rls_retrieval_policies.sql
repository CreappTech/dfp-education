-- ============================================================================
-- 00033: Fix RLS SELECT/USING helpers that re-read the target table.
--
-- Root cause: policies like `modulos_select using (public.modulo_en_mi_alcance(id))`
-- evaluate a SECURITY DEFINER helper that re-reads the SAME table. When the
-- driver issues `INSERT ... RETURNING` (supabase-js `.insert().select()`), the
-- SELECT policy is evaluated against the newly inserted row, but the helper's
-- own scan of the table cannot see that not-yet-committed tuple, so it returns
-- FALSE and PostgreSQL aborts with:
--   new row violates row-level security policy for table "modulos"
-- The same trap affects UPDATE ... RETURNING.
--
-- Fix: inline the scope predicate into the policy USING clause referencing the
-- row's own columns (programa_id / modulo_id / sede_id / material_id) instead
-- of re-reading the target table. Cross-table reads (modulos, materiales,
-- sede_programas, grupos, ...) remain safe because those rows are committed.
--
-- Helpers modulo_en_mi_alcance / material_en_mi_alcance / inventario_en_mi_alcance
-- are kept (used by distribucion_alumno policies and the test harness).
-- ============================================================================

-- ---- modulos ----
drop policy if exists modulos_select on public.modulos;
create policy modulos_select on public.modulos
  for select to authenticated
  using (
    public.user_role() = 'COORDINADOR_GENERAL'
    or (
      public.user_role() = 'COORDINADOR_PROGRAMA'
      and programa_id = public.ctx_programa_id()
    )
    or (
      public.user_role() in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS')
      and exists (
        select 1 from public.sede_programas sp
        where sp.programa_id = programa_id
          and sp.sede_id = any (public.usuario_sedes_ids())
      )
    )
    or (
      public.user_role() = 'TUTOR_GRUPO'
      and exists (
        select 1 from public.grupos g
        where g.programa_id = programa_id
          and (
            exists (
              select 1 from public.grupo_tutor_asignaciones gta
              where gta.grupo_id = g.id
                and gta.tutor_id = auth.uid()
                and gta.fecha_inicio <= current_date
                and (gta.fecha_fin is null or gta.fecha_fin >= current_date)
            )
            or exists (
              select 1 from public.reemplazos_tutor r
              where r.grupo_id = g.id
                and r.tutor_suplente_id = auth.uid()
            )
          )
      )
    )
  );

drop policy if exists modulos_update on public.modulos;
create policy modulos_update on public.modulos
  for update to authenticated
  using (
    public.user_role() = 'COORDINADOR_GENERAL'
    or (
      public.user_role() = 'COORDINADOR_PROGRAMA'
      and programa_id = public.ctx_programa_id()
    )
    or (
      public.user_role() in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS')
      and exists (
        select 1 from public.sede_programas sp
        where sp.programa_id = programa_id
          and sp.sede_id = any (public.usuario_sedes_ids())
      )
    )
    or (
      public.user_role() = 'TUTOR_GRUPO'
      and exists (
        select 1 from public.grupos g
        where g.programa_id = programa_id
          and (
            exists (
              select 1 from public.grupo_tutor_asignaciones gta
              where gta.grupo_id = g.id
                and gta.tutor_id = auth.uid()
                and gta.fecha_inicio <= current_date
                and (gta.fecha_fin is null or gta.fecha_fin >= current_date)
            )
            or exists (
              select 1 from public.reemplazos_tutor r
              where r.grupo_id = g.id
                and r.tutor_suplente_id = auth.uid()
            )
          )
      )
    )
  )
  with check (
    public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA')
    and (public.user_role() = 'COORDINADOR_GENERAL'
         or programa_id = public.ctx_programa_id())
  );

-- ---- materiales ----
drop policy if exists materiales_select on public.materiales;
create policy materiales_select on public.materiales
  for select to authenticated
  using (
    public.user_role() = 'COORDINADOR_GENERAL'
    or (
      public.user_role() = 'COORDINADOR_PROGRAMA'
      and exists (
        select 1 from public.modulos mod
        where mod.id = modulo_id
          and mod.programa_id = public.ctx_programa_id()
      )
    )
    or (
      public.user_role() in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS')
      and exists (
        select 1 from public.modulos mod
        join public.sede_programas sp on sp.programa_id = mod.programa_id
        where mod.id = modulo_id
          and sp.sede_id = any (public.usuario_sedes_ids())
      )
    )
    or (
      public.user_role() = 'TUTOR_GRUPO'
      and exists (
        select 1 from public.modulos mod
        join public.grupos g on g.programa_id = mod.programa_id
        where mod.id = modulo_id
          and (
            exists (
              select 1 from public.grupo_tutor_asignaciones gta
              where gta.grupo_id = g.id
                and gta.tutor_id = auth.uid()
                and gta.fecha_inicio <= current_date
                and (gta.fecha_fin is null or gta.fecha_fin >= current_date)
            )
            or exists (
              select 1 from public.reemplazos_tutor r
              where r.grupo_id = g.id
                and r.tutor_suplente_id = auth.uid()
            )
          )
      )
    )
  );

drop policy if exists materiales_update on public.materiales;
create policy materiales_update on public.materiales
  for update to authenticated
  using (
    public.user_role() = 'COORDINADOR_GENERAL'
    or (
      public.user_role() = 'COORDINADOR_PROGRAMA'
      and exists (
        select 1 from public.modulos mod
        where mod.id = modulo_id
          and mod.programa_id = public.ctx_programa_id()
      )
    )
    or (
      public.user_role() in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS')
      and exists (
        select 1 from public.modulos mod
        join public.sede_programas sp on sp.programa_id = mod.programa_id
        where mod.id = modulo_id
          and sp.sede_id = any (public.usuario_sedes_ids())
      )
    )
    or (
      public.user_role() = 'TUTOR_GRUPO'
      and exists (
        select 1 from public.modulos mod
        join public.grupos g on g.programa_id = mod.programa_id
        where mod.id = modulo_id
          and (
            exists (
              select 1 from public.grupo_tutor_asignaciones gta
              where gta.grupo_id = g.id
                and gta.tutor_id = auth.uid()
                and gta.fecha_inicio <= current_date
                and (gta.fecha_fin is null or gta.fecha_fin >= current_date)
            )
            or exists (
              select 1 from public.reemplazos_tutor r
              where r.grupo_id = g.id
                and r.tutor_suplente_id = auth.uid()
            )
          )
      )
    )
  )
  with check (
    public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA')
    and public.modulo_en_mi_alcance(modulo_id)
  );

-- ---- inventario_sede ----
drop policy if exists inventario_select on public.inventario_sede;
create policy inventario_select on public.inventario_sede
  for select to authenticated
  using (
    public.user_role() = 'COORDINADOR_GENERAL'
    or (
      public.user_role() = 'COORDINADOR_PROGRAMA'
      and sede_id = any (public.sedes_de_mi_programa())
      and public.material_en_mi_alcance(material_id)
    )
    or (
      public.user_role() in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS')
      and sede_id = any (public.usuario_sedes_ids())
    )
    or (
      public.user_role() = 'TUTOR_GRUPO'
      and exists (
        select 1 from public.materiales mat
        join public.modulos mod on mod.id = mat.modulo_id
        join public.grupos g on g.programa_id = mod.programa_id and g.sede_id = sede_id
        where mat.id = material_id
          and (
            exists (
              select 1 from public.grupo_tutor_asignaciones gta
              where gta.grupo_id = g.id
                and gta.tutor_id = auth.uid()
                and gta.fecha_inicio <= current_date
                and (gta.fecha_fin is null or gta.fecha_fin >= current_date)
            )
            or exists (
              select 1 from public.reemplazos_tutor r
              where r.grupo_id = g.id
                and r.tutor_suplente_id = auth.uid()
            )
          )
      )
    )
  );

drop policy if exists inventario_update on public.inventario_sede;
create policy inventario_update on public.inventario_sede
  for update to authenticated
  using (
    public.user_role() = 'COORDINADOR_GENERAL'
    or (
      public.user_role() = 'COORDINADOR_PROGRAMA'
      and sede_id = any (public.sedes_de_mi_programa())
      and public.material_en_mi_alcance(material_id)
    )
    or (
      public.user_role() in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS')
      and sede_id = any (public.usuario_sedes_ids())
    )
    or (
      public.user_role() = 'TUTOR_GRUPO'
      and exists (
        select 1 from public.materiales mat
        join public.modulos mod on mod.id = mat.modulo_id
        join public.grupos g on g.programa_id = mod.programa_id and g.sede_id = sede_id
        where mat.id = material_id
          and (
            exists (
              select 1 from public.grupo_tutor_asignaciones gta
              where gta.grupo_id = g.id
                and gta.tutor_id = auth.uid()
                and gta.fecha_inicio <= current_date
                and (gta.fecha_fin is null or gta.fecha_fin >= current_date)
            )
            or exists (
              select 1 from public.reemplazos_tutor r
              where r.grupo_id = g.id
                and r.tutor_suplente_id = auth.uid()
            )
          )
      )
    )
  )
  with check (
    public.user_role() in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA',
                           'COORDINADOR_SEDE', 'COORDINADOR_PAIS')
    and (
      public.user_role() = 'COORDINADOR_GENERAL'
      or (
        public.user_role() = 'COORDINADOR_PROGRAMA'
        and sede_id = any (public.sedes_de_mi_programa())
        and public.material_en_mi_alcance(material_id)
      )
      or (
        public.user_role() in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS')
        and sede_id = any (public.usuario_sedes_ids())
      )
    )
  );