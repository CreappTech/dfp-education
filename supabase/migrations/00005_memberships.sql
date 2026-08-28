-- ============================================================
-- Memberships + active context (Fase 1 / RN-P07 multi-role)
-- Reemplaza el modelo de rol único: los permisos se evalúan contra
-- las membresías y el contexto activo seleccionado por el usuario.
-- Las mutaciones de membresías se hacen SOLO vía funciones
-- SECURITY DEFINER (conservan la identidad del actor + reglas).
-- ============================================================

-- 1. memberships (usuario + rol + sede/programa/país)
CREATE TABLE IF NOT EXISTS public.memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.perfiles(id) ON DELETE CASCADE,
  role user_role NOT NULL,
  sede_id UUID REFERENCES public.sedes(id) ON DELETE CASCADE,
  programa_id UUID REFERENCES public.programas(id) ON DELETE CASCADE,
  country_id UUID REFERENCES public.countries(id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT memberships_scope_check CHECK (
    (role IN ('COORDINADOR_GENERAL', 'OFICIAL_DATOS')
      AND sede_id IS NULL AND programa_id IS NULL AND country_id IS NULL)
    OR (role = 'COORDINADOR_PAIS'
      AND country_id IS NOT NULL AND sede_id IS NULL AND programa_id IS NULL)
    OR (role = 'COORDINADOR_SEDE'
      AND sede_id IS NOT NULL AND programa_id IS NULL AND country_id IS NULL)
    OR (role IN ('COORDINADOR_PROGRAMA', 'PSICOSOCIAL')
      AND programa_id IS NOT NULL AND country_id IS NULL)
    OR (role = 'TUTOR_GRUPO' AND country_id IS NULL
      AND (programa_id IS NOT NULL OR (sede_id IS NULL AND programa_id IS NULL)))
  ),
  CONSTRAINT uq_membership UNIQUE NULLS NOT DISTINCT (user_id, role, sede_id, programa_id, country_id)
);

CREATE INDEX IF NOT EXISTS idx_memberships_user ON public.memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_memberships_sede ON public.memberships(sede_id);
CREATE INDEX IF NOT EXISTS idx_memberships_programa ON public.memberships(programa_id);
CREATE INDEX IF NOT EXISTS idx_memberships_country ON public.memberships(country_id);

DROP TRIGGER IF EXISTS trg_memberships_updated ON public.memberships;
CREATE TRIGGER trg_memberships_updated
  BEFORE UPDATE ON public.memberships
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- 2. active_context: contexto activo seleccionable por el usuario
CREATE TABLE IF NOT EXISTS public.active_context (
  user_id UUID PRIMARY KEY REFERENCES public.perfiles(id) ON DELETE CASCADE,
  membership_id UUID NOT NULL REFERENCES public.memberships(id) ON DELETE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. RLS
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.active_context ENABLE ROW LEVEL SECURITY;

-- 4. Helpers de contexto activo (SECURITY DEFINER: el owner salta RLS)
CREATE OR REPLACE FUNCTION public.active_membership()
RETURNS public.memberships AS $$
  SELECT m.*
  FROM public.active_context ac
  JOIN public.memberships m ON m.id = ac.membership_id
  WHERE ac.user_id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = '';

CREATE OR REPLACE FUNCTION public.user_role()
RETURNS user_role AS $$
  SELECT m.role
  FROM public.active_context ac
  JOIN public.memberships m ON m.id = ac.membership_id
  WHERE ac.user_id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = '';

CREATE OR REPLACE FUNCTION public.ctx_sede_id()
RETURNS uuid AS $$
  SELECT m.sede_id
  FROM public.active_context ac
  JOIN public.memberships m ON m.id = ac.membership_id
  WHERE ac.user_id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = '';

CREATE OR REPLACE FUNCTION public.ctx_programa_id()
RETURNS uuid AS $$
  SELECT m.programa_id
  FROM public.active_context ac
  JOIN public.memberships m ON m.id = ac.membership_id
  WHERE ac.user_id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = '';

CREATE OR REPLACE FUNCTION public.ctx_country_id()
RETURNS uuid AS $$
  SELECT m.country_id
  FROM public.active_context ac
  JOIN public.memberships m ON m.id = ac.membership_id
  WHERE ac.user_id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = '';

-- Alcance de país del contexto activo alcanza al usuario objetivo
CREATE OR REPLACE FUNCTION public.in_ctx_country(p_user_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.memberships m
    JOIN public.active_context ac ON ac.user_id = auth.uid()
    JOIN public.memberships acm ON acm.id = ac.membership_id
    WHERE m.user_id = p_user_id AND m.is_active AND acm.is_active
      AND m.country_id IS NOT NULL AND acm.country_id IS NOT NULL
      AND m.country_id = acm.country_id
  )
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = '';

-- Alcance de sede+programa del contexto activo alcanza al usuario objetivo
CREATE OR REPLACE FUNCTION public.in_ctx_programa(p_user_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.memberships m
    JOIN public.active_context ac ON ac.user_id = auth.uid()
    JOIN public.memberships acm ON acm.id = ac.membership_id
    WHERE m.user_id = p_user_id AND m.is_active AND acm.is_active
      AND m.programa_id IS NOT NULL AND acm.programa_id IS NOT NULL
      AND m.programa_id = acm.programa_id
      AND m.sede_id IS NOT NULL AND acm.sede_id IS NOT NULL
      AND m.sede_id = acm.sede_id
  )
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = '';

-- 5. Migración de datos: perfiles + asignaciones legacy → membresías
INSERT INTO public.memberships (user_id, role)
SELECT id, role FROM public.perfiles
WHERE role IN ('COORDINADOR_GENERAL', 'COORDINADOR_PAIS', 'COORDINADOR_SEDE', 'TUTOR_GRUPO')
ON CONFLICT DO NOTHING;

INSERT INTO public.memberships (user_id, role, country_id)
SELECT user_id, 'COORDINADOR_PAIS'::user_role, country_id
FROM public.coordinador_pais
ON CONFLICT DO NOTHING;

INSERT INTO public.memberships (user_id, role, sede_id)
SELECT DISTINCT cs.user_id, 'COORDINADOR_SEDE'::user_role, cs.sede_id
FROM public.coordinador_sede cs
ON CONFLICT DO NOTHING;

INSERT INTO public.memberships (user_id, role)
SELECT p.id, p.role FROM public.perfiles p
WHERE NOT EXISTS (SELECT 1 FROM public.memberships m WHERE m.user_id = p.id)
  AND p.role IN ('COORDINADOR_GENERAL', 'COORDINADOR_PAIS', 'COORDINADOR_SEDE', 'TUTOR_GRUPO')
ON CONFLICT DO NOTHING;

-- 6. Seed de contexto activo (primera membresía activa por usuario)
INSERT INTO public.active_context (user_id, membership_id)
SELECT DISTINCT ON (user_id) user_id, id
FROM public.memberships
WHERE is_active
ORDER BY user_id, created_at
ON CONFLICT (user_id) DO NOTHING;

-- 7. Políticas SELECT sobre memberships
CREATE POLICY "memberships_select_own" ON public.memberships
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "memberships_select_general" ON public.memberships
  FOR SELECT TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

CREATE POLICY "memberships_select_pais" ON public.memberships
  FOR SELECT TO authenticated
  USING (public.user_role() = 'COORDINADOR_PAIS' AND public.in_ctx_country(user_id));

CREATE POLICY "memberships_select_programa" ON public.memberships
  FOR SELECT TO authenticated
  USING (public.user_role() = 'COORDINADOR_PROGRAMA' AND public.in_ctx_programa(user_id));

-- 8. Políticas sobre active_context (solo lectura propia; escrituras vía función)
CREATE POLICY "active_context_select_own" ON public.active_context
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- 9. Extiende lectura de perfiles para coord. país y coord. programa
CREATE POLICY "perfiles_select_pais" ON public.perfiles
  FOR SELECT TO authenticated
  USING (public.user_role() = 'COORDINADOR_PAIS' AND public.in_ctx_country(id));

CREATE POLICY "perfiles_select_programa" ON public.perfiles
  FOR SELECT TO authenticated
  USING (public.user_role() = 'COORDINADOR_PROGRAMA' AND public.in_ctx_programa(id));

-- 10. Mutaciones de membresías (solo vía funciones; sin INSERT/UPDATE/DELETE directo)
CREATE OR REPLACE FUNCTION public.crear_membresia(
  p_user_id uuid,
  p_role user_role,
  p_sede_id uuid DEFAULT NULL,
  p_programa_id uuid DEFAULT NULL,
  p_country_id uuid DEFAULT NULL,
  p_is_active boolean DEFAULT true,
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

  INSERT INTO public.memberships (user_id, role, sede_id, programa_id, country_id, is_active)
  VALUES (p_user_id, p_role, p_sede_id, p_programa_id, p_country_id, p_is_active)
  ON CONFLICT (user_id, role, sede_id, programa_id, country_id)
  DO UPDATE SET is_active = EXCLUDED.is_active, updated_at = now()
  RETURNING id INTO v_id;

  PERFORM public.log_audit('membership.create', 'membership', v_id, p_ip, p_user_agent);
  RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

CREATE OR REPLACE FUNCTION public.editar_membresia(
  p_membership_id uuid,
  p_role user_role,
  p_sede_id uuid DEFAULT NULL,
  p_programa_id uuid DEFAULT NULL,
  p_country_id uuid DEFAULT NULL,
  p_is_active boolean DEFAULT true,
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
      country_id = p_country_id, is_active = p_is_active, updated_at = now()
  WHERE id = p_membership_id
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN RAISE EXCEPTION 'membership not found'; END IF;
  PERFORM public.log_audit('membership.update', 'membership', v_id, p_ip, p_user_agent);
  RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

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
  IF public.user_role() <> 'COORDINADOR_GENERAL' THEN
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

CREATE OR REPLACE FUNCTION public.seleccionar_contexto(p_membership_id uuid)
RETURNS void AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.memberships
    WHERE id = p_membership_id AND user_id = v_uid AND is_active
  ) THEN
    RAISE EXCEPTION 'membership is not available for this user';
  END IF;

  INSERT INTO public.active_context (user_id, membership_id)
  VALUES (v_uid, p_membership_id)
  ON CONFLICT (user_id) DO UPDATE SET membership_id = EXCLUDED.membership_id, updated_at = now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- 11. Privilegios mínimos
REVOKE ALL ON TABLE public.memberships FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.memberships TO authenticated;

REVOKE ALL ON TABLE public.active_context FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.active_context TO authenticated;

REVOKE ALL ON FUNCTION public.active_membership() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.active_membership() TO authenticated;

REVOKE ALL ON FUNCTION public.ctx_sede_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ctx_sede_id() TO authenticated;
REVOKE ALL ON FUNCTION public.ctx_programa_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ctx_programa_id() TO authenticated;
REVOKE ALL ON FUNCTION public.ctx_country_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ctx_country_id() TO authenticated;
REVOKE ALL ON FUNCTION public.in_ctx_country(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.in_ctx_country(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.in_ctx_programa(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.in_ctx_programa(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.crear_membresia(uuid, user_role, uuid, uuid, uuid, boolean, inet, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.crear_membresia(uuid, user_role, uuid, uuid, uuid, boolean, inet, text) TO authenticated;
REVOKE ALL ON FUNCTION public.editar_membresia(uuid, user_role, uuid, uuid, uuid, boolean, inet, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.editar_membresia(uuid, user_role, uuid, uuid, uuid, boolean, inet, text) TO authenticated;
REVOKE ALL ON FUNCTION public.revocar_membresia(uuid, inet, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revocar_membresia(uuid, inet, text) TO authenticated;
REVOKE ALL ON FUNCTION public.seleccionar_contexto(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seleccionar_contexto(uuid) TO authenticated;