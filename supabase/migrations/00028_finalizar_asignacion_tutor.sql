-- ============================================================
-- 00028: Finalizar asignación manual de tutor a grupo
--
-- Feature "Planeación de clases": el coordinador asigna manualmente
-- un tutor a un grupo (motivo='otro') y debe poder finalizar esa
-- asignación. grupo_tutor_asignaciones solo tiene grants SELECT/INSERT
-- (00021), así que el cierre se expone como RPC SECURITY DEFINER que
-- replica el guard de alcance de los coordinadores y audita el cambio.
-- ============================================================

create or replace function public.finalizar_asignacion_tutor(
  p_asignacion_id uuid,
  p_ip inet default null,
  p_user_agent text default null
) returns uuid
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_grupo_id uuid;
  v_fecha_fin date;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select grupo_id, fecha_fin into v_grupo_id, v_fecha_fin
  from public.grupo_tutor_asignaciones gta
  where gta.id = p_asignacion_id;

  if not found then
    raise exception 'asignación no encontrada';
  end if;

  if v_fecha_fin is not null then
    raise exception 'la asignación ya está finalizada';
  end if;

  if public.user_role() not in ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA')
     or not public.grupo_en_mi_alcance(v_grupo_id) then
    raise exception 'forbidden: no autorizado para finalizar esta asignación';
  end if;

  update public.grupo_tutor_asignaciones
     set fecha_fin = current_date
   where id = p_asignacion_id;

  perform public.log_audit(
    'ASIGNACION_TUTOR_FINALIZADA',
    'grupo_tutor_asignaciones',
    p_asignacion_id,
    p_ip,
    p_user_agent
  );

  return p_asignacion_id;
end;
$$;

grant execute on function public.finalizar_asignacion_tutor(uuid, inet, text) to authenticated;