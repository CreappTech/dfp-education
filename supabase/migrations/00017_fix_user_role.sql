-- ============================================================
-- Fix: public.user_role() fallback + relax membership RPC checks
-- Reason: some service/admin users may have legacy perfiles.role set
-- but no active_context row; previous user_role() returned NULL and
-- caused membership RPCs to reject even when the caller is a
-- COORDINADOR_GENERAL according to perfiles.role.
-- ============================================================

-- 0. Guard: ensure the schema expected by the app is present.
ALTER TABLE public.memberships
  ADD COLUMN IF NOT EXISTS estado_asignacion TEXT;

UPDATE public.memberships
SET estado_asignacion = 'asignado'
WHERE estado_asignacion IS NULL;

ALTER TABLE public.memberships
  ALTER COLUMN estado_asignacion SET DEFAULT 'asignado';

ALTER TABLE public.memberships
  ALTER COLUMN estado_asignacion SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'memberships_estado_asignacion_check'
  ) THEN
    ALTER TABLE public.memberships
      ADD CONSTRAINT memberships_estado_asignacion_check
      CHECK (estado_asignacion IN ('pendiente', 'asignado'));
  END IF;
END $$;

-- 1. Replace public.user_role() to prefer active context, fallback to perfiles.role
CREATE OR REPLACE FUNCTION public.user_role()
RETURNS user_role AS $$
  SELECT COALESCE(
    (SELECT m.role FROM public.active_context ac JOIN public.memberships m ON m.id = ac.membership_id WHERE ac.user_id = auth.uid()),
    (SELECT p.role FROM public.perfiles p WHERE p.id = auth.uid())
  )
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = '';

-- 2. Update crear_membresia to allow callers that are COORDINADOR_GENERAL
--    either through active_context or through perfiles.role (legacy).
CREATE OR REPLACE FUNCTION public.crear_membresia(
  p_user_id uuid,
  p_role user_role,
  p_sede_id uuid DEFAULT NULL,
  p_programa_id uuid DEFAULT NULL,
  p_country_id uuid DEFAULT NULL,
  p_is_active boolean DEFAULT true,
  p_estado_asignacion text DEFAULT 'asignado',
  p_ip inet DEFAULT NULL,
  p_user_agent text DEFAULT NULL
)
RETURNS uuid AS $$
DECLARE
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT (
    public.user_role() = 'COORDINADOR_GENERAL'
    OR EXISTS (SELECT 1 FROM public.perfiles p WHERE p.id = auth.uid() AND p.role = 'COORDINADOR_GENERAL')
  ) THEN
    RAISE EXCEPTION 'forbidden: only COORDINADOR_GENERAL creates memberships';
  END IF;
  IF p_user_id IS NULL OR p_role IS NULL THEN
    RAISE EXCEPTION 'user_id and role are required';
  END IF;

  INSERT INTO public.memberships
    (user_id, role, sede_id, programa_id, country_id, is_active, estado_asignacion)
  VALUES
    (p_user_id, p_role, p_sede_id, p_programa_id, p_country_id, p_is_active, p_estado_asignacion)
  ON CONFLICT (user_id, role, sede_id, programa_id, country_id)
  DO UPDATE SET is_active = EXCLUDED.is_active, updated_at = now()
  RETURNING id INTO v_id;

  PERFORM public.log_audit('membership.create', 'membership', v_id, p_ip, p_user_agent);
  RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- 3. Update editar_membresia similarly
CREATE OR REPLACE FUNCTION public.editar_membresia(
  p_membership_id uuid,
  p_role user_role,
  p_sede_id uuid DEFAULT NULL,
  p_programa_id uuid DEFAULT NULL,
  p_country_id uuid DEFAULT NULL,
  p_is_active boolean DEFAULT true,
  p_estado_asignacion text DEFAULT 'asignado',
  p_ip inet DEFAULT NULL,
  p_user_agent text DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_id uuid;
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT (
    public.user_role() = 'COORDINADOR_GENERAL'
    OR EXISTS (SELECT 1 FROM public.perfiles p WHERE p.id = auth.uid() AND p.role = 'COORDINADOR_GENERAL')
  ) THEN
    RAISE EXCEPTION 'forbidden: only COORDINADOR_GENERAL edits memberships';
  END IF;

  UPDATE public.memberships
  SET role = p_role, sede_id = p_sede_id, programa_id = p_programa_id,
      country_id = p_country_id, is_active = p_is_active,
      estado_asignacion = p_estado_asignacion, updated_at = now()
  WHERE id = p_membership_id
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN RAISE EXCEPTION 'membership not found'; END IF;
  PERFORM public.log_audit('membership.update', 'membership', v_id, p_ip, p_user_agent);
  RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- 4. Update revocar_membresia similarly
CREATE OR REPLACE FUNCTION public.revocar_membresia(
  p_membership_id uuid,
  p_ip inet DEFAULT NULL,
  p_user_agent text DEFAULT NULL
)
RETURNS void AS $$
DECLARE
  v_user_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT (
    public.user_role() = 'COORDINADOR_GENERAL'
    OR EXISTS (SELECT 1 FROM public.perfiles p WHERE p.id = auth.uid() AND p.role = 'COORDINADOR_GENERAL')
  ) THEN
    RAISE EXCEPTION 'forbidden: only COORDINADOR_GENERAL revokes memberships';
  END IF;

  SELECT user_id INTO v_user_id FROM public.memberships WHERE id = p_membership_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'membership not found'; END IF;

  UPDATE public.memberships SET is_active = false, updated_at = now() WHERE id = p_membership_id;

  DELETE FROM public.active_context WHERE membership_id = p_membership_id;

  INSERT INTO public.active_context (user_id, membership_id)
  SELECT m.user_id, m.id
  FROM public.memberships m
  WHERE m.user_id = v_user_id AND m.is_active
  ORDER BY m.created_at
  LIMIT 1
  ON CONFLICT (user_id) DO NOTHING;

  PERFORM public.log_audit('membership.revoke', 'membership', p_membership_id, p_ip, p_user_agent);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- 5. Ensure execute grants for authenticated
REVOKE ALL ON FUNCTION public.user_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.user_role() TO authenticated;

REVOKE ALL ON FUNCTION public.crear_membresia(uuid, user_role, uuid, uuid, uuid, boolean, text, inet, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.crear_membresia(uuid, user_role, uuid, uuid, uuid, boolean, text, inet, text) TO authenticated;

REVOKE ALL ON FUNCTION public.editar_membresia(uuid, user_role, uuid, uuid, uuid, boolean, text, inet, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.editar_membresia(uuid, user_role, uuid, uuid, uuid, boolean, text, inet, text) TO authenticated;

REVOKE ALL ON FUNCTION public.revocar_membresia(uuid, inet, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revocar_membresia(uuid, inet, text) TO authenticated;

-- 6. Log migration
SELECT public.log_audit('migration.00017', 'schema', NULL, NULL, 'fix_user_role_and_membership_rpcs');
