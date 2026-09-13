-- ============================================================
-- 00026: Fix SELECT policy de grupos (INSERT ... RETURNING)
--
-- Bug: crearGrupo usa `.insert(...).select('id').single()` →
-- INSERT ... RETURNING. La política grupos_select evaluaba
-- `grupo_en_mi_alcance(id)`, función que re-lee public.grupos
-- por el id. El snapshot de la misma instrucción no ve la fila
-- recién insertada → not found → false → 42501
-- ("new row violates row-level security policy"), para TODOS
-- los roles (el chequeo de existencia precede al de rol).
--
-- Solución: reemplazar grupos_select por una expresión
-- column-based que replica la semántica de grupo_en_mi_alcance
-- sin re-leer public.grupos (para TUTOR usa una subquery sobre
-- grupo_tutor_asignaciones, tabla distinta y visible).
-- grupos_update se mantiene: en UPDATE la fila pre-existe y el
-- snapshot sí la ve.
-- ============================================================

drop policy grupos_select on public.grupos;

create policy grupos_select on public.grupos
  for select to authenticated
  using (
    public.user_role() = 'COORDINADOR_GENERAL'
    or (public.user_role() = 'COORDINADOR_PROGRAMA'
        and programa_id = public.ctx_programa_id()
        and sede_id = any (public.sedes_de_mi_programa()))
    or (public.user_role() in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS')
        and sede_id = any (public.usuario_sedes_ids()))
    or (public.user_role() = 'TUTOR_GRUPO'
        and exists (select 1 from public.grupo_tutor_asignaciones a
                    where a.grupo_id = grupos.id and a.tutor_id = auth.uid()))
  );