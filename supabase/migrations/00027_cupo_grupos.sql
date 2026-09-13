-- ============================================================
-- 00027: Cupo de alumnos por grupo
--
-- Feature: los grupos tienen una capacidad máxima configurable
-- (cupo). null = sin límite. Al crear el grupo el coordinador
-- define el cupo; al llegar al límite no se pueden asignar más
-- alumnos (se rechaza el INSERT en grupo_alumnos con 23514).
--
-- El trigger cuenta los alumnos activos del grupo al insertar
-- una nueva membresía. Es SECURITY DEFINER para que el conteo
-- no dependa de la RLS del usuario que inserta.
-- ============================================================

alter table public.grupos
  add column cupo int check (cupo is null or cupo >= 1);

create or replace function public.chk_cupo_grupos()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_cupo int;
  v_activos int;
begin
  select g.cupo into v_cupo
  from public.grupos g
  where g.id = new.grupo_id;

  if v_cupo is not null then
    select count(*) into v_activos
    from public.grupo_alumnos ga
    where ga.grupo_id = new.grupo_id
      and ga.fecha_salida is null;

    if v_activos >= v_cupo then
      raise exception 'El grupo alcanzó su cupo de % alumnos', v_cupo
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_cupo_grupos
  before insert on public.grupo_alumnos
  for each row execute function public.chk_cupo_grupos();