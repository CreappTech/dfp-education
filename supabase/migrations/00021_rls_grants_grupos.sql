-- ============================================================
-- 00021: Módulo Grupos & Rotación — RLS + grants
-- spec: §4 y §4.1
-- ============================================================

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

-- 4.1 Grants (obligatorio, patrón del repo) -----------------------------------
revoke all on table
  public.alumnos, public.sede_programas, public.grupos, public.grupo_alumnos,
  public.grupo_tutor_asignaciones, public.ciclos_rotacion,
  public.ciclo_rotacion_tutores, public.reemplazos_tutor,
  public.sesiones_clase, public.asistencias
from anon, public;

grant select on public.alumnos to authenticated;
grant select, insert, delete on public.sede_programas to authenticated;
grant select, insert, update on public.grupos to authenticated;
grant select, insert, update on public.grupo_alumnos to authenticated;
grant select, insert on public.grupo_tutor_asignaciones to authenticated;
grant select, insert, update on public.ciclos_rotacion to authenticated;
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