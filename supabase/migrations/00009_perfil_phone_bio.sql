-- Perfil: campos editables propios (teléfono y biografía)
-- Los usuarios solo pueden actualizar su propio perfil (perfiles_update_own,
-- que además preserva el role). phone/bio no participan en ese with_check.

alter table public.perfiles
  add column if not exists phone text,
  add column if not exists bio text;