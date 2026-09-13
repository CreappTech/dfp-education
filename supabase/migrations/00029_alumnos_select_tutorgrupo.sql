-- ============================================================
-- 00029: Regresión día-sesión — TUTOR_GRUPO lee alumnos de sus grupos
--
-- La vista de asistencia (getSesionConAsistencia, src/lib/dal/grupos.ts)
-- consulta la tabla alumnos con el cliente autenticado. La política
-- alumnos_select (00021) solo concedía lectura a coordinadores, así que
-- un tutor veía 0 filas y la columna "Estudiante" se renderizaba vacía
-- (nombres='—', apellidos='' -> ', —').
--
-- Se amplía la política con una rama TUTOR_GRUPO que replica el alcance
-- de ga_select: el alumno pertenece a un grupo donde el tutor tiene
-- una asignación vigente o es suplente de un reemplazo. Las consultas
-- anidadas pasan por las políticas ya existentes de grupo_alumnos,
-- grupo_tutor_asignaciones y reemplazos_tutor (tutor_id = auth.uid()
-- / tutor_suplente_id = auth.uid()), que sí conceden lectura al tutor.
-- ============================================================

drop policy if exists alumnos_select on public.alumnos;

create policy alumnos_select on public.alumnos
  for select to authenticated
  using (
    public.user_role() = 'COORDINADOR_GENERAL'
    or (public.user_role() = 'COORDINADOR_PROGRAMA'
        and sede_id = any (public.sedes_de_mi_programa()))
    or (public.user_role() in ('COORDINADOR_SEDE', 'COORDINADOR_PAIS')
        and sede_id = any (public.usuario_sedes_ids()))
    or (public.user_role() = 'TUTOR_GRUPO' and exists (
          select 1 from public.grupo_alumnos ga
          where ga.alumno_id = alumnos.id
            and (
              exists (select 1 from public.grupo_tutor_asignaciones a
                      where a.grupo_id = ga.grupo_id and a.tutor_id = auth.uid())
              or exists (select 1 from public.reemplazos_tutor r
                         where r.grupo_id = ga.grupo_id and r.tutor_suplente_id = auth.uid())
            )
        ))
  );