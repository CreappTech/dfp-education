-- ============================================================
-- Programa Social DFP — Phase 1 Schema
-- Migración inicial: catálogos territoriales, perfiles, sedes
-- ============================================================

-- 0. Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Roles enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM (
      'COORDINADOR_GENERAL',
      'COORDINADOR_PAIS',
      'COORDINADOR_SEDE',
      'TUTOR_GRUPO'
    );
  END IF;
END $$;

-- 2. Countries
CREATE TABLE IF NOT EXISTS countries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Cities
CREATE TABLE IF NOT EXISTS cities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country_id UUID NOT NULL REFERENCES countries(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cities_country ON cities(country_id);

-- 4. Sedes (churches / locations)
CREATE TABLE IF NOT EXISTS sedes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  city_id UUID NOT NULL REFERENCES cities(id) ON DELETE RESTRICT,
  address TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sedes_city ON sedes(city_id);

-- 5. Profiles (linked to Supabase Auth users)
-- NOTE: FK to auth.users cannot be created from the SQL editor due to
-- schema permissions. We enforce the link at the application layer
-- (perfiles.id must match an auth.users.id). A follow-up migration
-- run with service_role can add the FK constraint.
CREATE TABLE IF NOT EXISTS perfiles (
  id UUID PRIMARY KEY,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'TUTOR_GRUPO',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Coordinador <-> Sede assignments (RBAC + TBAC)
CREATE TABLE IF NOT EXISTS coordinador_sede (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES perfiles(id) ON DELETE CASCADE,
  sede_id UUID NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, sede_id)
);

CREATE INDEX IF NOT EXISTS idx_cs_user ON coordinador_sede(user_id);
CREATE INDEX IF NOT EXISTS idx_cs_sede ON coordinador_sede(sede_id);

-- 7. Coordinador <-> Pais assignments (for COORDINADOR_PAIS)
CREATE TABLE IF NOT EXISTS coordinador_pais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES perfiles(id) ON DELETE CASCADE,
  country_id UUID NOT NULL REFERENCES countries(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, country_id)
);

CREATE INDEX IF NOT EXISTS idx_cp_user ON coordinador_pais(user_id);
CREATE INDEX IF NOT EXISTS idx_cp_country ON coordinador_pais(country_id);

-- 8. Programs
CREATE TABLE IF NOT EXISTS programas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Audit log (append-only)
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID,
  actor_role user_role,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id UUID,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_log(entity, entity_id);

-- Block UPDATE/DELETE on audit_log
CREATE OR REPLACE FUNCTION prevent_audit_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only: UPDATE and DELETE are not allowed';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_no_update ON audit_log;
CREATE TRIGGER trg_audit_no_update
  BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_mutation();

-- 10. Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_perfiles_updated ON perfiles;
CREATE TRIGGER trg_perfiles_updated
  BEFORE UPDATE ON perfiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- RLS Policies
-- ============================================================

ALTER TABLE perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE coordinador_sede ENABLE ROW LEVEL SECURITY;
ALTER TABLE coordinador_pais ENABLE ROW LEVEL SECURITY;
ALTER TABLE sedes ENABLE ROW LEVEL SECURITY;
ALTER TABLE cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE programas ENABLE ROW LEVEL SECURITY;

-- Helper: get current user's role (public schema, not auth)
CREATE OR REPLACE FUNCTION public.user_role()
RETURNS user_role AS $$
  SELECT role FROM perfiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- perfiles: users can read their own profile; COORDINADOR_GENERAL can read all
CREATE POLICY "perfiles_select_own" ON perfiles
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "perfiles_select_general" ON perfiles
  FOR SELECT USING (public.user_role() = 'COORDINADOR_GENERAL');

-- perfiles: users can insert their own profile (first login auto-creation)
CREATE POLICY "perfiles_insert_own" ON perfiles
  FOR INSERT WITH CHECK (id = auth.uid());

-- perfiles: users can update their own profile (limited fields)
CREATE POLICY "perfiles_update_own" ON perfiles
  FOR UPDATE USING (id = auth.uid());

-- coordinador_sede: users can see their own assignments; COORDINADOR_GENERAL can see all
CREATE POLICY "cs_select_own" ON coordinador_sede
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "cs_select_general" ON coordinador_sede
  FOR SELECT USING (public.user_role() = 'COORDINADOR_GENERAL');

-- coordinador_pais: users can see their own assignments; COORDINADOR_GENERAL can see all
CREATE POLICY "cp_select_own" ON coordinador_pais
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "cp_select_general" ON coordinador_pais
  FOR SELECT USING (public.user_role() = 'COORDINADOR_GENERAL');

-- sedes: authenticated users can read active sedes
CREATE POLICY "sedes_select" ON sedes
  FOR SELECT USING (is_active = true);

-- cities: authenticated users can read
CREATE POLICY "cities_select" ON cities
  FOR SELECT USING (true);

-- countries: authenticated users can read
CREATE POLICY "countries_select" ON countries
  FOR SELECT USING (true);

-- audit_log: only COORDINADOR_GENERAL and COORDINADOR_PAIS can read
CREATE POLICY "audit_select_general" ON audit_log
  FOR SELECT USING (public.user_role() = 'COORDINADOR_GENERAL');

CREATE POLICY "audit_select_pais" ON audit_log
  FOR SELECT USING (public.user_role() = 'COORDINADOR_PAIS');

-- audit_log: insert via function (security definer)
CREATE POLICY "audit_insert" ON audit_log
  FOR INSERT WITH CHECK (true);

-- programas: authenticated users can read active programs
CREATE POLICY "programas_select" ON programas
  FOR SELECT USING (is_active = true);

-- ============================================================
-- Helper: log audit entry (called from app layer)
-- ============================================================
CREATE OR REPLACE FUNCTION public.log_audit(
  p_action TEXT,
  p_entity TEXT,
  p_entity_id UUID DEFAULT NULL,
  p_ip INET DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO audit_log (actor_user_id, actor_role, action, entity, entity_id, ip_address, user_agent)
  VALUES (
    auth.uid(),
    public.user_role(),
    p_action,
    p_entity,
    p_entity_id,
    p_ip,
    p_user_agent
  ) RETURNING id INTO v_id;

  RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- Seed: minimal data for dev
-- ============================================================

INSERT INTO countries (name, code) VALUES
  ('Colombia', 'CO'),
  ('México', 'MX'),
  ('España', 'ES')
ON CONFLICT (code) DO NOTHING;

INSERT INTO cities (country_id, name)
SELECT id, city_name FROM
  (VALUES ('CO', 'Bogotá'), ('CO', 'Medellín'), ('CO', 'Cali'), ('CO', 'Barranquilla'),
          ('MX', 'Ciudad de México'), ('MX', 'Guadalajara'),
          ('ES', 'Madrid'), ('ES', 'Barcelona'))
  AS cities_data(code, city_name)
JOIN countries c ON c.code = cities_data.code
ON CONFLICT DO NOTHING;

INSERT INTO programas (name, description) VALUES
  ('Nueva Generación', 'Enfoque en niños, niñas y adolescentes (NNA) en desarrollo integral'),
  ('Recién Convertido', 'Acompañamiento y discipulado inicial para nuevos creyentes'),
  ('Discipulado', 'Formación continua y profundización espiritual')
ON CONFLICT DO NOTHING;
