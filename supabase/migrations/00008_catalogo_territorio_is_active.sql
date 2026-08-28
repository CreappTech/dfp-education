-- ============================================================
-- Soft-delete en catálogos territoriales
-- - is_active en countries, departamentos, municipios y barrios
-- - countries: policies de escritura para COORDINADOR_GENERAL
--   (hoy solo tenía SELECT mediante countries_select)
-- - Grants de countries alineados con el resto de catálogos
-- ============================================================

-- 1. is_active -------------------------------------------------
ALTER TABLE public.countries
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.departamentos
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.municipios
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.barrios
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

-- 2. RLS countries: escritura solo COORDINADOR_GENERAL ---------
CREATE POLICY "countries_insert_admin" ON public.countries
  FOR INSERT TO authenticated WITH CHECK (public.user_role() = 'COORDINADOR_GENERAL');

CREATE POLICY "countries_update_admin" ON public.countries
  FOR UPDATE TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

-- 3. Grants countries -------------------------------------------
REVOKE ALL ON TABLE public.countries FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.countries TO authenticated;