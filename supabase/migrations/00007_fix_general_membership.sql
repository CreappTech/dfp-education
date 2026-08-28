-- ============================================================
-- Reparación de datos: membresía COORDINADOR_GENERAL para el admin
--
-- El usuario 98c6ba7b-5e7d-45e5-a919-3b9ef8d97834 tiene
-- perfiles.role = COORDINADOR_GENERAL (campo legado), pero su único
-- membership es TUTOR_GRUPO (insert sin auditoría) y active_context
-- apunta a él. Como el rol se resuelve desde el contexto activo
-- (multi-rol, RN-P07), el usuario veía el menú de tutor sin
-- "Catálogos" ni "Usuarios". Esta migración:
--   1. crea/activa la membresía COORDINADOR_GENERAL (scope NULL)
--   2. apunta el contexto activo a esa membresía
--   3. elimina la membresía huérfana TUTOR_GRUPO
-- Idempotente: puede re-ejecutarse sin efectos colaterales.
-- ============================================================

DO $$
DECLARE
  v_user  uuid := '98c6ba7b-5e7d-45e5-a919-3b9ef8d97834';
  v_stale uuid := '75c508eb-7fae-406b-b586-0c57ce5216aa';
  v_id    uuid;
BEGIN
  -- 1. membresía general (scope NULL)
  INSERT INTO public.memberships (user_id, role)
  VALUES (v_user, 'COORDINADOR_GENERAL')
  ON CONFLICT (user_id, role, sede_id, programa_id, country_id)
  DO UPDATE SET is_active = true, updated_at = now()
  RETURNING id INTO v_id;

  -- 2. contexto activo -> membresía general
  INSERT INTO public.active_context (user_id, membership_id)
  VALUES (v_user, v_id)
  ON CONFLICT (user_id) DO UPDATE
    SET membership_id = EXCLUDED.membership_id, updated_at = now();

  -- 3. eliminar la membresía huérfana TUTOR_GRUPO (su referencia de
  --    active_context ya fue reasignada en el paso anterior)
  DELETE FROM public.memberships
  WHERE id = v_stale AND user_id = v_user AND role = 'TUTOR_GRUPO';
END $$;