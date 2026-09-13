-- ============================================================
-- 00022: Módulo Grupos & Rotación — nombres de perfiles en alcance
-- Resuelve el gap C3: COORDINADOR_PROGRAMA no puede leer perfiles
-- ajenos por RLS (in_ctx_programa exige sede en ambos lados).
-- Estos RPCs security-definer exponen nombres SOLO en alcance.
-- ============================================================

-- Tutores disponibles (TUTOR_GRUPO activos) dentro del alcance del caller:
-- GENERAL → todos; coord. programa → sedes de su programa; coord. sede/país →
-- sedes de su jurisdicción (usuario_sedes_ids).
create or replace function public.tutores_disponibles()
returns table (tutor_id uuid, full_name text)
language sql
stable security definer
set search_path to ''
as $$
  select m.user_id as tutor_id, p.full_name
  from public.memberships m
  join public.perfiles p on p.id = m.user_id
  where m.role = 'TUTOR_GRUPO'
    and m.is_active
    and p.is_active
    and (
      public.user_role() = 'COORDINADOR_GENERAL'
      or (m.sede_id is not null and m.sede_id = any (public.sedes_de_mi_programa()))
      or (public.user_role() in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS')
          and m.sede_id is not null and m.sede_id = any (public.usuario_sedes_ids()))
    )
  order by p.full_name;
$$;

-- Nombres de un lote de perfiles, SOLO para identidades en alcance del caller:
-- el propio usuario, coordinador general, o integrantes (tutor asignado,
-- suplente de reemplazo o registrador de alumnos) de grupos en su alcance.
create or replace function public.nombres_de_perfiles(p_user_ids uuid[])
returns table (perfil_id uuid, full_name text)
language sql
stable security definer
set search_path to ''
as $$
  select p.id as perfil_id, p.full_name
  from public.perfiles p
  where p.id = any (p_user_ids)
    and auth.uid() is not null
    and (
      p.id = auth.uid()
      or public.user_role() = 'COORDINADOR_GENERAL'
      or exists (
        select 1 from public.grupo_tutor_asignaciones a
        where a.tutor_id = p.id and public.grupo_en_mi_alcance(a.grupo_id)
      )
      or exists (
        select 1 from public.reemplazos_tutor r
        where r.tutor_suplente_id = p.id and public.grupo_en_mi_alcance(r.grupo_id)
      )
      or exists (
        select 1 from public.grupo_alumnos ga
        where ga.registrado_por = p.id and public.grupo_en_mi_alcance(ga.grupo_id)
      )
    );
$$;

revoke all on function public.tutores_disponibles() from public, anon;
revoke all on function public.nombres_de_perfiles(uuid[]) from public, anon;
grant execute on function public.tutores_disponibles() to authenticated;
grant execute on function public.nombres_de_perfiles(uuid[]) to authenticated;