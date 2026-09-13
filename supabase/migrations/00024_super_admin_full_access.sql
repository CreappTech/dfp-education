-- ============================================================
-- 00024 — Rol SUPER_ADMIN (paso 2/2): acceso total.
--
-- SUPER_ADMIN se comporta como COORDINADOR_GENERAL (máximo acceso)
-- en TODAS las políticas RLS y funciones definer sin reescribirlas:
-- public.user_role() mapea internamente SUPER_ADMIN → COORDINADOR_GENERAL
-- para auth.uid(), tanto desde el contexto activo como desde el
-- fallback perfiles.role.
--
-- La membresía y el perfil conservan el valor literal 'SUPER_ADMIN'
-- para que la app de usuario lo muestre como rol propio.
-- ============================================================

-- 1. Permitir membresías SUPER_ADMIN sin alcance territorial
--    (branch idéntica a COORDINADOR_GENERAL). Se preserve el estado
--    real de la BD (incluye ramas OFICIAL_DATOS/PSICOSOCIAL).
ALTER TABLE public.memberships DROP CONSTRAINT memberships_scope_check;

ALTER TABLE public.memberships ADD CONSTRAINT memberships_scope_check CHECK (
  (role IN ('SUPER_ADMIN', 'COORDINADOR_GENERAL', 'OFICIAL_DATOS')
    AND sede_id IS NULL AND programa_id IS NULL AND country_id IS NULL)
  OR (role = 'COORDINADOR_PAIS'
    AND country_id IS NOT NULL AND sede_id IS NULL AND programa_id IS NULL)
  OR (role = 'COORDINADOR_SEDE'
    AND sede_id IS NOT NULL AND programa_id IS NULL AND country_id IS NULL)
  OR (role IN ('COORDINADOR_PROGRAMA', 'PSICOSOCIAL')
    AND programa_id IS NOT NULL AND country_id IS NULL)
  OR (role = 'TUTOR_GRUPO' AND country_id IS NULL
    AND (sede_id IS NOT NULL OR programa_id IS NOT NULL
         OR (sede_id IS NULL AND programa_id IS NULL)))
);

-- 2. user_role(): mapear SUPER_ADMIN → COORDINADOR_GENERAL
-- (nombres de tipo calificados: el runner de migraciones no resuelve
--  el tipo user_role de forma no calificada).
CREATE OR REPLACE FUNCTION public.user_role()
RETURNS public.user_role AS $$
  SELECT CASE
    WHEN r = 'SUPER_ADMIN'::public.user_role THEN 'COORDINADOR_GENERAL'::public.user_role
    ELSE r
  END
  FROM (
    SELECT COALESCE(
      (SELECT m.role FROM public.active_context ac JOIN public.memberships m
         ON m.id = ac.membership_id WHERE ac.user_id = auth.uid()),
      (SELECT p.role FROM public.perfiles p WHERE p.id = auth.uid())
    ) AS r
  ) s
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = '';

REVOKE ALL ON FUNCTION public.user_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.user_role() TO authenticated;

SELECT public.log_audit('migration.00024', 'schema', NULL, NULL, 'super_admin_full_access');