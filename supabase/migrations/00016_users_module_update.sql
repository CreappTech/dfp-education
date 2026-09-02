-- ============================================================
-- Módulo de Usuarios — Limpieza de roles obsoletos +
-- estado_asignacion para COORDINADOR_PROGRAMA pendiente
-- ============================================================
-- OFICIAL_DATOS y PSICOSOCIAL se eliminan del enum porque no
-- tienen filas reales y sus funciones quedan sin dueño hasta
-- la fase 2. COORDINADOR_SEDE ya existía desde 00001.

-- 1. Crear enum temporal sin roles obsoletos
CREATE TYPE user_role_v2 AS ENUM (
  'COORDINADOR_GENERAL',
  'COORDINADOR_PAIS',
  'COORDINADOR_SEDE',
  'TUTOR_GRUPO',
  'COORDINADOR_PROGRAMA'
);

-- 2. Migrar perfiles.role → perfiles.role_v2
ALTER TABLE public.perfiles ADD COLUMN role_v2 user_role_v2;

UPDATE public.perfiles
SET role_v2 = role::text::user_role_v2
WHERE role::text IN (
  'COORDINADOR_GENERAL','COORDINADOR_PAIS','COORDINADOR_SEDE',
  'TUTOR_GRUPO','COORDINADOR_PROGRAMA'
);

-- Fallback para oficial_datos/psicosocial (no hay filas reales)
UPDATE public.perfiles
SET role_v2 = 'TUTOR_GRUPO'::user_role_v2
WHERE role::text IN ('OFICIAL_DATOS','PSICOSOCIAL');

-- 3. Migrar memberships.role → memberships.role_v2
ALTER TABLE public.memberships ADD COLUMN role_v2 user_role_v2;

UPDATE public.memberships
SET role_v2 = role::text::user_role_v2;

UPDATE public.memberships
SET role_v2 = 'TUTOR_GRUPO'::user_role_v2
WHERE role::text IN ('OFICIAL_DATOS','PSICOSOCIAL');

-- 4. Drop columns viejas + constraints dependientes
ALTER TABLE public.memberships DROP CONSTRAINT IF EXISTS memberships_scope_check;
ALTER TABLE public.memberships DROP CONSTRAINT IF EXISTS uq_membership;
ALTER TABLE public.perfiles DROP COLUMN role;
ALTER TABLE public.memberships DROP COLUMN role;

-- 5. Renombrar columnas nuevas
ALTER TABLE public.perfiles RENAME COLUMN role_v2 TO role;
ALTER TABLE public.memberships RENAME COLUMN role_v2 TO role;

-- 6. Drop old enum, rename new
DROP TYPE user_role;
ALTER TYPE user_role_v2 RENAME TO user_role;

-- 7. NOT NULL + defaults
ALTER TABLE public.perfiles
  ALTER COLUMN role SET NOT NULL,
  ALTER COLUMN role SET DEFAULT 'TUTOR_GRUPO'::user_role;

ALTER TABLE public.memberships
  ALTER COLUMN role SET NOT NULL;

-- 8. Agregar estado_asignacion
ALTER TABLE public.memberships
  ADD COLUMN estado_asignacion TEXT NOT NULL DEFAULT 'asignado'
  CHECK (estado_asignacion IN ('pendiente', 'asignado'));

-- 9. Re-create CHECK constraint actualizado (5 roles activos)
ALTER TABLE public.memberships ADD CONSTRAINT memberships_scope_check CHECK (
  (role = 'COORDINADOR_GENERAL'
    AND sede_id IS NULL AND programa_id IS NULL AND country_id IS NULL)
  OR (role = 'COORDINADOR_PAIS'
    AND country_id IS NOT NULL AND sede_id IS NULL AND programa_id IS NULL)
  OR (role = 'COORDINADOR_SEDE'
    AND sede_id IS NOT NULL AND programa_id IS NULL AND country_id IS NULL)
  OR (role = 'COORDINADOR_PROGRAMA'
    AND country_id IS NULL
    AND ((programa_id IS NOT NULL AND estado_asignacion = 'asignado')
         OR (programa_id IS NULL AND estado_asignacion = 'pendiente')))
  OR (role = 'TUTOR_GRUPO' AND country_id IS NULL
    AND (programa_id IS NOT NULL OR (sede_id IS NULL AND programa_id IS NULL)))
);

-- 10. Re-create unique constraint
ALTER TABLE public.memberships
  ADD CONSTRAINT uq_membership UNIQUE NULLS NOT DISTINCT
    (user_id, role, sede_id, programa_id, country_id);

-- 11. Re-create funciones que dependen del tipo user_role
CREATE OR REPLACE FUNCTION public.user_role()
RETURNS user_role AS $$
  SELECT m.role
  FROM public.active_context ac
  JOIN public.memberships m ON m.id = ac.membership_id
  WHERE ac.user_id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = '';

CREATE OR REPLACE FUNCTION public.active_membership()
RETURNS public.memberships AS $$
  SELECT m.*
  FROM public.active_context ac
  JOIN public.memberships m ON m.id = ac.membership_id
  WHERE ac.user_id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = '';

-- 12. Actualizar función crear_membresia (agregar p_estado_asignacion)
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
  IF public.user_role() <> 'COORDINADOR_GENERAL' THEN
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

-- 13. Actualizar función editar_membresia (agregar p_estado_asignacion)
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
  IF public.user_role() <> 'COORDINADOR_GENERAL' THEN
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

-- 14. Re-grant EXECUTE con firmas actualizadas
REVOKE ALL ON FUNCTION public.crear_membresia(uuid, user_role, uuid, uuid, uuid, boolean, text, inet, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.crear_membresia(uuid, user_role, uuid, uuid, uuid, boolean, text, inet, text) TO authenticated;

REVOKE ALL ON FUNCTION public.editar_membresia(uuid, user_role, uuid, uuid, uuid, boolean, text, inet, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.editar_membresia(uuid, user_role, uuid, uuid, uuid, boolean, text, inet, text) TO authenticated;

-- 15. Audit de la migración
SELECT public.log_audit('migration.00016', 'schema', NULL, NULL, 'users_module_update');
