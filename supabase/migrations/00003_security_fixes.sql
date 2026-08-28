-- ============================================================
-- Security hardening — fixes privilege escalation and open policies
-- - perfiles: no self-escalation of role on INSERT/UPDATE
-- - audit_log: only authenticated users may insert
-- - catálogos (countries/cities/sedes/programas): only authenticated
-- - log_audit(): no longer callable by anon/public; requires auth.uid()
-- ============================================================

-- H1: perfiles INSERT must force TUTOR_GRUPO (no self-assigned roles)
DROP POLICY IF EXISTS "perfiles_insert_own" ON perfiles;
CREATE POLICY "perfiles_insert_own" ON perfiles
  FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid() AND role = 'TUTOR_GRUPO');

-- H2: perfiles UPDATE must NOT allow changing the role (privilege escalation)
DROP POLICY IF EXISTS "perfiles_update_own" ON perfiles;
CREATE POLICY "perfiles_update_own" ON perfiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = (SELECT role FROM perfiles WHERE id = auth.uid())
  );

-- H3: audit_log inserts only for authenticated users (prevents log forgery/spam)
DROP POLICY IF EXISTS "audit_insert" ON audit_log;
CREATE POLICY "audit_insert" ON audit_log
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- H4: catalogs now require authentication (no anonymous reads)
DROP POLICY IF EXISTS "cities_select" ON cities;
CREATE POLICY "cities_select" ON cities
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "countries_select" ON countries;
CREATE POLICY "countries_select" ON countries
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "sedes_select" ON sedes;
CREATE POLICY "sedes_select" ON sedes
  FOR SELECT
  TO authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "programas_select" ON programas;
CREATE POLICY "programas_select" ON programas
  FOR SELECT
  TO authenticated
  USING (is_active = true);

-- H5: log_audit() is SECURITY DEFINER (bypasses RLS). Restrict callers to
-- authenticated and harden the body against anonymous calls.
REVOKE EXECUTE ON FUNCTION public.log_audit(text, text, uuid, inet, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_audit(text, text, uuid, inet, text) TO authenticated;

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
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  INSERT INTO public.audit_log (actor_user_id, actor_role, action, entity, entity_id, ip_address, user_agent)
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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- ============================================================
-- Security hardening (part 2): restrict coordinator read policies
-- to authenticated and harden SECURITY DEFINER functions.
-- - _select_general / audit policies: TO authenticated (no anon)
-- - user_role(): explicit security definer hardening + search_path
-- - trigger functions: explicit search_path
-- ============================================================

-- H6: Coordinator/audit read policies only for authenticated users
DROP POLICY IF EXISTS "perfiles_select_general" ON perfiles;
CREATE POLICY "perfiles_select_general" ON perfiles
  FOR SELECT TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "cs_select_general" ON coordinador_sede;
CREATE POLICY "cs_select_general" ON coordinador_sede
  FOR SELECT TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "cp_select_general" ON coordinador_pais;
CREATE POLICY "cp_select_general" ON coordinador_pais
  FOR SELECT TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "audit_select_general" ON audit_log;
CREATE POLICY "audit_select_general" ON audit_log
  FOR SELECT TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "audit_select_pais" ON audit_log;
CREATE POLICY "audit_select_pais" ON audit_log
  FOR SELECT TO authenticated USING (public.user_role() = 'COORDINADOR_PAIS');

-- H7: user_role(): no anon access; harden search_path
REVOKE EXECUTE ON FUNCTION public.user_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.user_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.user_role()
RETURNS user_role AS $$
  SELECT p.role FROM public.perfiles p WHERE p.id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = '';

-- H8: log_audit(): harden search_path (identifiers already qualified)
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
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  INSERT INTO public.audit_log (actor_user_id, actor_role, action, entity, entity_id, ip_address, user_agent)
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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- H9: Trigger functions: harden search_path
CREATE OR REPLACE FUNCTION public.prevent_audit_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only: UPDATE and DELETE are not allowed';
END;
$$ LANGUAGE plpgsql SET search_path = '';

CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = '';