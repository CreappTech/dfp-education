-- ============================================================
-- RLS gate: memberships + active_context (Fase 1 multi-rol)
--
-- Verifica aislamiento por rol y alcance territorial y el
-- comportamiento de las RPC de gestión de membresías.
--
-- Cómo correrlo:
--   opción A (MCP / psql): ejecutar el contenido completo en una
--     sola conexión (toda la verificación corre en una transacción;
--     si algo falla, la transacción aborta y se reporta el error).
--   opción B: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f rls_memberships.sql
--
-- No deja residuos: crea fixtures con ids fijos y los elimina al final.
-- ============================================================

-- 0. Fixtures (runner/owner, sin RLS de por medio)
INSERT INTO public.countries (id, name, code)
VALUES
  ('f1111111-0000-4000-8000-000000000001', 'RLS-PaisA', 'RPA'),
  ('f1111111-0000-4000-8000-000000000002', 'RLS-PaisB', 'RPB')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.departamentos (id, country_id, name)
VALUES ('f2222222-0000-4000-8000-000000000099', 'f1111111-0000-4000-8000-000000000001', 'RLS-DeptoA')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.municipios (id, departamento_id, name)
VALUES ('f2222222-0000-4000-8000-000000000001', 'f2222222-0000-4000-8000-000000000099', 'RLS-MunicipioA')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.sedes (id, municipio_id, name, is_active)
VALUES ('f3333333-0000-4000-8000-000000000001', 'f2222222-0000-4000-8000-000000000001', 'RLS-SedeA', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.programas (id, name, description, is_active)
VALUES
  ('f4444444-0000-4000-8000-000000000001', 'RLS-ProgramaA', NULL, true),
  ('f4444444-0000-4000-8000-000000000002', 'RLS-ProgramaB', NULL, true)
ON CONFLICT (id) DO NOTHING;

-- Usuarios simulados (uid = id de perfil)
INSERT INTO public.perfiles (id, full_name, role)
VALUES
  ('f0000000-0000-4000-8000-000000000001', 'RLS General',    'TUTOR_GRUPO'),
  ('f0000000-0000-4000-8000-000000000002', 'RLS Pais A',      'TUTOR_GRUPO'),
  ('f0000000-0000-4000-8000-000000000003', 'RLS Programa',    'TUTOR_GRUPO'),
  ('f0000000-0000-4000-8000-000000000004', 'RLS TutorA',      'TUTOR_GRUPO'),
  ('f0000000-0000-4000-8000-000000000005', 'RLS TutorB',      'TUTOR_GRUPO'),
  ('f0000000-0000-4000-8000-000000000006', 'RLS Coord Pais B','TUTOR_GRUPO'),
  ('f0000000-0000-4000-8000-000000000007', 'RLS Coord Pais A','TUTOR_GRUPO'),
  ('f0000000-0000-4000-8000-000000000008', 'RLS Coord Pendiente','TUTOR_GRUPO')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.memberships (user_id, role, sede_id, programa_id, country_id)
VALUES
  ('f0000000-0000-4000-8000-000000000001', 'COORDINADOR_GENERAL', NULL, NULL, NULL),
  ('f0000000-0000-4000-8000-000000000002', 'COORDINADOR_PAIS', NULL, NULL, 'f1111111-0000-4000-8000-000000000001'),
  ('f0000000-0000-4000-8000-000000000002', 'COORDINADOR_PROGRAMA', 'f3333333-0000-4000-8000-000000000001', 'f4444444-0000-4000-8000-000000000002', NULL),
  ('f0000000-0000-4000-8000-000000000003', 'COORDINADOR_PROGRAMA', 'f3333333-0000-4000-8000-000000000001', 'f4444444-0000-4000-8000-000000000001', NULL),
  ('f0000000-0000-4000-8000-000000000004', 'TUTOR_GRUPO', 'f3333333-0000-4000-8000-000000000001', 'f4444444-0000-4000-8000-000000000001', NULL),
  ('f0000000-0000-4000-8000-000000000005', 'TUTOR_GRUPO', 'f3333333-0000-4000-8000-000000000001', 'f4444444-0000-4000-8000-000000000002', NULL),
  ('f0000000-0000-4000-8000-000000000006', 'COORDINADOR_PAIS', NULL, NULL, 'f1111111-0000-4000-8000-000000000002'),
  ('f0000000-0000-4000-8000-000000000007', 'COORDINADOR_PAIS', NULL, NULL, 'f1111111-0000-4000-8000-000000000001'),
  ('f0000000-0000-4000-8000-000000000008', 'COORDINADOR_PROGRAMA', NULL, NULL, NULL)
ON CONFLICT DO NOTHING;

-- Contextos activos
INSERT INTO public.active_context (user_id, membership_id)
SELECT m.user_id, m.id
FROM public.memberships m
WHERE (m.user_id = 'f0000000-0000-4000-8000-000000000001' AND m.role = 'COORDINADOR_GENERAL')
   OR (m.user_id = 'f0000000-0000-4000-8000-000000000002' AND m.role = 'COORDINADOR_PAIS')
   OR (m.user_id = 'f0000000-0000-4000-8000-000000000003' AND m.role = 'COORDINADOR_PROGRAMA')
   OR (m.user_id = 'f0000000-0000-4000-8000-000000000004' AND m.role = 'TUTOR_GRUPO')
   OR (m.user_id = 'f0000000-0000-4000-8000-000000000005' AND m.role = 'TUTOR_GRUPO')
   OR (m.user_id = 'f0000000-0000-4000-8000-000000000006' AND m.role = 'COORDINADOR_PAIS')
   OR (m.user_id = 'f0000000-0000-4000-8000-000000000007' AND m.role = 'COORDINADOR_PAIS')
ON CONFLICT (user_id) DO NOTHING;

CREATE TEMP TABLE IF NOT EXISTS tg_new_membership (id uuid NOT NULL);

-- (nota: la tabla temp NO se usa con SET ROLE: los roles simulados no
--  tienen privilegios sobre objetos creados por el owner. El id de la
--  membresía creada se limpia por cascada al borrar el perfil fixture.)

-- ============================================================
-- T1. anon: sin acceso a nada
-- ============================================================
SET LOCAL role anon;

DO $$
DECLARE n int;
BEGIN
  -- perfiles/memberships: o bien RLS niega filas, o bien falta privilegio de tabla (ambos válidos)
  BEGIN
    SELECT count(*) INTO n FROM public.perfiles;
    IF n IS DISTINCT FROM 0 THEN RAISE EXCEPTION 'T1 fail: anon ve % perfiles', n; END IF;

    SELECT count(*) INTO n FROM public.memberships;
    IF n IS DISTINCT FROM 0 THEN RAISE EXCEPTION 'T1 fail: anon ve % memberships', n; END IF;
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    PERFORM public.user_role();
    RAISE EXCEPTION 'T1 fail: user_role() no falló para anon';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END $$;

RESET ROLE;

-- ============================================================
-- T2. COORDINADOR_GENERAL: ve todos los fixtures
-- ============================================================
SET LOCAL request.jwt.claims = '{"sub":"f0000000-0000-4000-8000-000000000001","role":"authenticated"}';
SET LOCAL role authenticated;

DO $$
DECLARE n int;
DECLARE r public.user_role;
BEGIN
  SELECT public.user_role() INTO r;
  IF r <> 'COORDINADOR_GENERAL' THEN RAISE EXCEPTION 'T2 fail: rol %', r; END IF;

  SELECT count(*) FILTER (WHERE id IN (
    'f0000000-0000-4000-8000-000000000001',
    'f0000000-0000-4000-8000-000000000002',
    'f0000000-0000-4000-8000-000000000003',
    'f0000000-0000-4000-8000-000000000004',
    'f0000000-0000-4000-8000-000000000005',
    'f0000000-0000-4000-8000-000000000006',
    'f0000000-0000-4000-8000-000000000007'
  )) INTO n FROM public.perfiles;
  IF n <> 7 THEN RAISE EXCEPTION 'T2 fail: general ve %/7 fixtures', n; END IF;

  SELECT count(*) FILTER (WHERE user_id IN (
    'f0000000-0000-4000-8000-000000000001',
    'f0000000-0000-4000-8000-000000000002',
    'f0000000-0000-4000-8000-000000000003',
    'f0000000-0000-4000-8000-000000000004',
    'f0000000-0000-4000-8000-000000000005',
    'f0000000-0000-4000-8000-000000000006',
    'f0000000-0000-4000-8000-000000000007',
    'f0000000-0000-4000-8000-000000000008'
  )) INTO n FROM public.memberships;
  IF n <> 9 THEN RAISE EXCEPTION 'T2 fail: general ve %/9 membresías fixture', n; END IF;
END $$;

-- Gestiona membresías y registra auditoría (transaccional)
DO $$
DECLARE v_id uuid;
BEGIN
  PERFORM public.crear_membresia(
    'f0000000-0000-4000-8000-000000000004',
    'TUTOR_GRUPO',
    NULL, NULL, NULL,
    true, NULL, NULL
  );
END $$;

-- T2b. un no-general (pais, y tutor) NO pueden gestionar membresías
SET LOCAL request.jwt.claims = '{"sub":"f0000000-0000-4000-8000-000000000002","role":"authenticated"}';

DO $$
BEGIN
  BEGIN
    PERFORM public.crear_membresia('f0000000-0000-4000-8000-000000000005', 'TUTOR_GRUPO', NULL, NULL, NULL, true, NULL, NULL);
    RAISE EXCEPTION 'T2b fail: pais pudo crear membresía';
  EXCEPTION
    WHEN OTHERS THEN
      IF SQLERRM NOT LIKE '%COORDINADOR_GENERAL%' THEN RAISE; END IF;
  END;
END $$;

SET LOCAL request.jwt.claims = '{"sub":"f0000000-0000-4000-8000-000000000004","role":"authenticated"}';

DO $$
BEGIN
  BEGIN
    PERFORM public.revocar_membresia('f0000000-0000-4000-8000-000000000005');
    RAISE EXCEPTION 'T2b fail: tutor pudo revocar membresía';
  EXCEPTION
    WHEN OTHERS THEN
      IF SQLERRM NOT LIKE '%COORDINADOR_GENERAL%' THEN RAISE; END IF;
  END;
END $$;

RESET ROLE;

-- ============================================================
-- T3. COORDINADOR_PAIS: solo usuarios de su país
-- ============================================================
SET LOCAL request.jwt.claims = '{"sub":"f0000000-0000-4000-8000-000000000002","role":"authenticated"}';
SET LOCAL role authenticated;

DO $$
DECLARE n int;
DECLARE c uuid;
DECLARE r public.user_role;
BEGIN
  SELECT public.user_role() INTO r;
  IF r <> 'COORDINADOR_PAIS' THEN RAISE EXCEPTION 'T3 fail: rol %', r; END IF;

  SELECT public.ctx_country_id() INTO c;
  IF c IS DISTINCT FROM 'f1111111-0000-4000-8000-000000000001' THEN
    RAISE EXCEPTION 'T3 fail: ctx country %', c;
  END IF;

  -- ve a sí mismo + el otro coordinador de país A (misma membresía de país)
  SELECT count(*) FILTER (WHERE id IN (
    'f0000000-0000-4000-8000-000000000002',
    'f0000000-0000-4000-8000-000000000007'
  )) INTO n FROM public.perfiles;
  IF n <> 2 THEN RAISE EXCEPTION 'T3 fail: país ve %/2 perfiles del país', n; END IF;

  -- NO ve: coordinador país B, tutores (sin country en membresía),
  -- coordinador de programa, ni el general
  SELECT count(*) FILTER (WHERE id IN (
    'f0000000-0000-4000-8000-000000000006',
    'f0000000-0000-4000-8000-000000000004',
    'f0000000-0000-4000-8000-000000000005',
    'f0000000-0000-4000-8000-000000000003',
    'f0000000-0000-4000-8000-000000000001'
  )) INTO n FROM public.perfiles;
  IF n <> 0 THEN RAISE EXCEPTION 'T3 fail: país ve perfiles fuera de su país'; END IF;
END $$;

RESET ROLE;

-- ============================================================
-- T4. COORDINADOR_PROGRAMA: solo su sede+programa
-- ============================================================
SET LOCAL request.jwt.claims = '{"sub":"f0000000-0000-4000-8000-000000000003","role":"authenticated"}';
SET LOCAL role authenticated;

DO $$
DECLARE n int;
DECLARE r public.user_role;
BEGIN
  SELECT public.user_role() INTO r;
  IF r <> 'COORDINADOR_PROGRAMA' THEN RAISE EXCEPTION 'T4 fail: rol %', r; END IF;

  -- ve a sí mismo + TutorA (misma sede+programa)
  SELECT count(*) FILTER (WHERE id IN (
    'f0000000-0000-4000-8000-000000000003',
    'f0000000-0000-4000-8000-000000000004'
  )) INTO n FROM public.perfiles;
  IF n <> 2 THEN RAISE EXCEPTION 'T4 fail: programa ve %/2', n; END IF;

  -- NO ve a TutorB (otro programa) ni al general/pais
  SELECT count(*) FILTER (WHERE id IN (
    'f0000000-0000-4000-8000-000000000005',
    'f0000000-0000-4000-8000-000000000001',
    'f0000000-0000-4000-8000-000000000002'
  )) INTO n FROM public.perfiles;
  IF n <> 0 THEN RAISE EXCEPTION 'T4 fail: programa ve perfiles fuera de su alcance'; END IF;
END $$;

RESET ROLE;

-- ============================================================
-- T5. Cambio de contexto activo (seleccionar_contexto)
-- El usuario 'pais' tiene 2 membresías: cambiar de contexto
-- debe reflejar el nuevo rol.
-- ============================================================
SET LOCAL request.jwt.claims = '{"sub":"f0000000-0000-4000-8000-000000000002","role":"authenticated"}';
SET LOCAL role authenticated;

DO $$
DECLARE
  v_pais_membership uuid;
  v_prog_membership uuid;
  r public.user_role;
BEGIN
  SELECT id INTO v_pais_membership FROM public.memberships
  WHERE user_id = 'f0000000-0000-4000-8000-000000000002' AND role = 'COORDINADOR_PAIS';

  SELECT id INTO v_prog_membership FROM public.memberships
  WHERE user_id = 'f0000000-0000-4000-8000-000000000002' AND role = 'COORDINADOR_PROGRAMA';

  PERFORM public.seleccionar_contexto(v_prog_membership);
  SELECT public.user_role() INTO r;
  IF r <> 'COORDINADOR_PROGRAMA' THEN RAISE EXCEPTION 'T5 fail: tras switch rol %', r; END IF;

  PERFORM public.seleccionar_contexto(v_pais_membership);
  SELECT public.user_role() INTO r;
  IF r <> 'COORDINADOR_PAIS' THEN RAISE EXCEPTION 'T5 fail: tras volver rol %', r; END IF;

  -- Contexto ajeno debe rechazarse
  BEGIN
    PERFORM public.seleccionar_contexto('00000000-0000-4000-8000-000000000000');
    RAISE EXCEPTION 'T5 fail: aceptó contexto ajeno';
  EXCEPTION
    WHEN OTHERS THEN
      IF SQLERRM NOT LIKE '%not available%' THEN RAISE; END IF;
  END;
END $$;

RESET ROLE;

-- ============================================================
-- T6. COORDINADOR_PROGRAMA pendiente: ve solo su perfil
-- ============================================================
-- Simular un usuario con estado_asignacion = 'pendiente'
UPDATE public.memberships
SET estado_asignacion = 'pendiente'
WHERE user_id = 'f0000000-0000-4000-8000-000000000008'
  AND role = 'COORDINADOR_PROGRAMA';

SET LOCAL request.jwt.claims = '{"sub":"f0000000-0000-4000-8000-000000000008","role":"authenticated"}';
SET LOCAL role authenticated;

DO $$
DECLARE n int;
DECLARE r public.user_role;
BEGIN
  SELECT public.user_role() INTO r;
  IF r <> 'COORDINADOR_PROGRAMA' THEN RAISE EXCEPTION 'T6 fail: rol %', r; END IF;

  -- Pendiente coordinador should see no one (fail-closed RLS)
  SELECT count(*) INTO n FROM public.perfiles;
  IF n <> 0 THEN RAISE EXCEPTION 'T6 fail: pendiente ve % perfiles', n; END IF;

  -- Should not be able to manage memberships
  BEGIN
    PERFORM public.crear_membresia('f0000000-0000-4000-8000-000000000008', 'TUTOR_GRUPO', NULL, NULL, NULL, true, NULL, NULL);
    RAISE EXCEPTION 'T6 fail: pendiente pudo crear membresía';
  EXCEPTION
    WHEN OTHERS THEN
      IF SQLERRM NOT LIKE '%COORDINADOR_GENERAL%' THEN RAISE; END IF;
  END;
END $$;

RESET ROLE;

-- Restore estado_asignacion
UPDATE public.memberships
SET estado_asignacion = 'asignado'
WHERE user_id = 'f0000000-0000-4000-8000-000000000008'
  AND role = 'COORDINADOR_PROGRAMA';

-- ============================================================
-- Cleanup
-- ============================================================
-- audit_log es append-only: se deshabilita su trigger durante el
-- borrado de las líneas de auditoría generadas por los fixtures.
ALTER TABLE public.audit_log DISABLE TRIGGER trg_audit_no_update;
DELETE FROM public.audit_log
WHERE actor_user_id IN (
  'f0000000-0000-4000-8000-000000000001',
  'f0000000-0000-4000-8000-000000000002'
);
ALTER TABLE public.audit_log ENABLE TRIGGER trg_audit_no_update;

DELETE FROM public.perfiles WHERE id IN (
  'f0000000-0000-4000-8000-000000000001',
  'f0000000-0000-4000-8000-000000000002',
  'f0000000-0000-4000-8000-000000000003',
  'f0000000-0000-4000-8000-000000000004',
  'f0000000-0000-4000-8000-000000000005',
  'f0000000-0000-4000-8000-000000000006',
  'f0000000-0000-4000-8000-000000000007',
  'f0000000-0000-4000-8000-000000000008'
);

DELETE FROM public.sedes WHERE id = 'f3333333-0000-4000-8000-000000000001';
DELETE FROM public.municipios WHERE id = 'f2222222-0000-4000-8000-000000000001';
DELETE FROM public.departamentos WHERE id = 'f2222222-0000-4000-8000-000000000099';
DELETE FROM public.programas WHERE id IN ('f4444444-0000-4000-8000-000000000001', 'f4444444-0000-4000-8000-000000000002');
DELETE FROM public.countries WHERE id IN ('f1111111-0000-4000-8000-000000000001', 'f1111111-0000-4000-8000-000000000002');

SELECT 'RLS_MEMBERSHIPS_TESTS_PASS' AS result;