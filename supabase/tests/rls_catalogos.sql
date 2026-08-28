-- ============================================================
-- RLS gate: catálogos territoriales + sedes + programas
--
-- Verifica que la escritura de los 5 catálogos queda restringida
-- a COORDINADOR_GENERAL (según user_role del contexto activo),
-- que la lectura es para cualquier authenticated, y que las
-- políticas '..._select_admin' permiten ver registros inactivos
-- solo al general.
--
-- Cómo correrlo:
--   opción A (MCP / psql): ejecutar el contenido completo en una
--     sola conexión (toda la verificación corre en una transacción;
--     si algo falla, la transacción aborta y se reporta el error).
--   opción B: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f rls_catalogos.sql
--
-- No deja residuos: crea fixtures con ids fijos y los elimina al final.
-- ============================================================

-- 0. Fixtures (runner/owner, sin RLS de por medio)
INSERT INTO public.countries (id, name, code)
VALUES ('f5555555-0000-4000-8000-000000000001', 'RLS-CatPais', 'RCT')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.departamentos (id, country_id, name)
VALUES ('f5555555-0000-4000-8000-000000000011', 'f5555555-0000-4000-8000-000000000001', 'RLS-CatDepto')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.municipios (id, departamento_id, name)
VALUES ('f5555555-0000-4000-8000-000000000021', 'f5555555-0000-4000-8000-000000000011', 'RLS-CatMuni')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.barrios (id, municipio_id, name)
VALUES ('f5555555-0000-4000-8000-000000000031', 'f5555555-0000-4000-8000-000000000021', 'RLS-CatBarrio')
ON CONFLICT (id) DO NOTHING;

-- Sede deliberadamente inactiva: solo el general debe verla (select_admin)
INSERT INTO public.sedes (id, municipio_id, barrio_id, name, address, is_active)
VALUES ('f5555555-0000-4000-8000-000000000041', 'f5555555-0000-4000-8000-000000000021', 'f5555555-0000-4000-8000-000000000031', 'RLS-CatSede', 'Calle RLS 123', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.programas (id, name, description, is_active)
VALUES
  ('f5555555-0000-4000-8000-000000000051', 'RLS-CatProg', NULL, true),
  ('f5555555-0000-4000-8000-000000000052', 'RLS-CatProgInact', NULL, false)
ON CONFLICT (id) DO NOTHING;

-- Usuarios simulados (uid = id de perfil): general + país + tutor
INSERT INTO public.perfiles (id, full_name, role)
VALUES
  ('f0000000-0000-4000-8000-000000000001', 'RLS General', 'TUTOR_GRUPO'),
  ('f0000000-0000-4000-8000-000000000002', 'RLS Pais A',   'TUTOR_GRUPO'),
  ('f0000000-0000-4000-8000-000000000004', 'RLS TutorA',   'TUTOR_GRUPO')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.memberships (user_id, role, sede_id, programa_id, country_id)
VALUES
  ('f0000000-0000-4000-8000-000000000001', 'COORDINADOR_GENERAL', NULL, NULL, NULL),
  ('f0000000-0000-4000-8000-000000000002', 'COORDINADOR_PAIS', NULL, NULL, 'f5555555-0000-4000-8000-000000000001'),
  ('f0000000-0000-4000-8000-000000000004', 'TUTOR_GRUPO', 'f5555555-0000-4000-8000-000000000041', 'f5555555-0000-4000-8000-000000000051', NULL)
ON CONFLICT DO NOTHING;

INSERT INTO public.active_context (user_id, membership_id)
SELECT m.user_id, m.id
FROM public.memberships m
WHERE (m.user_id = 'f0000000-0000-4000-8000-000000000001' AND m.role = 'COORDINADOR_GENERAL')
   OR (m.user_id = 'f0000000-0000-4000-8000-000000000002' AND m.role = 'COORDINADOR_PAIS')
   OR (m.user_id = 'f0000000-0000-4000-8000-000000000004' AND m.role = 'TUTOR_GRUPO')
ON CONFLICT (user_id) DO NOTHING;

-- ============================================================
-- T1. anon: sin acceso a los catálogos
-- ============================================================
SET LOCAL role anon;

DO $$
DECLARE n int;
BEGIN
  -- o bien RLS niega filas, o bien falta privilegio de tabla (ambos válidos)
  BEGIN
    SELECT count(*) INTO n FROM public.departamentos WHERE id = 'f5555555-0000-4000-8000-000000000011';
    IF n IS DISTINCT FROM 0 THEN RAISE EXCEPTION 'T1 fail: anon ve departamentos'; END IF;
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    SELECT count(*) INTO n FROM public.municipios WHERE id = 'f5555555-0000-4000-8000-000000000021';
    IF n IS DISTINCT FROM 0 THEN RAISE EXCEPTION 'T1 fail: anon ve municipios'; END IF;
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    SELECT count(*) INTO n FROM public.barrios WHERE id = 'f5555555-0000-4000-8000-000000000031';
    IF n IS DISTINCT FROM 0 THEN RAISE EXCEPTION 'T1 fail: anon ve barrios'; END IF;
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    SELECT count(*) INTO n FROM public.sedes WHERE id = 'f5555555-0000-4000-8000-000000000041';
    IF n IS DISTINCT FROM 0 THEN RAISE EXCEPTION 'T1 fail: anon ve sedes'; END IF;
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    SELECT count(*) INTO n FROM public.programas WHERE id = 'f5555555-0000-4000-8000-000000000051';
    IF n IS DISTINCT FROM 0 THEN RAISE EXCEPTION 'T1 fail: anon ve programas'; END IF;
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END $$;

RESET ROLE;

-- ============================================================
-- T2. COORDINADOR_GENERAL: ve todo (incl. inactivos) y escribe
-- ============================================================
SET LOCAL request.jwt.claims = '{"sub":"f0000000-0000-4000-8000-000000000001","role":"authenticated"}';
SET LOCAL role authenticated;

DO $$
DECLARE n int;
DECLARE r public.user_role;
BEGIN
  SELECT public.user_role() INTO r;
  IF r <> 'COORDINADOR_GENERAL' THEN RAISE EXCEPTION 'T2 fail: rol %', r; END IF;

  SELECT count(*) INTO n FROM public.departamentos WHERE id = 'f5555555-0000-4000-8000-000000000011';
  IF n <> 1 THEN RAISE EXCEPTION 'T2 fail: general ve %/1 depto', n; END IF;

  SELECT count(*) INTO n FROM public.municipios WHERE id = 'f5555555-0000-4000-8000-000000000021';
  IF n <> 1 THEN RAISE EXCEPTION 'T2 fail: general ve %/1 municipio', n; END IF;

  SELECT count(*) INTO n FROM public.barrios WHERE id = 'f5555555-0000-4000-8000-000000000031';
  IF n <> 1 THEN RAISE EXCEPTION 'T2 fail: general ve %/1 barrio', n; END IF;

  -- Sede inactiva visible SOLO por select_admin
  SELECT count(*) INTO n FROM public.sedes WHERE id = 'f5555555-0000-4000-8000-000000000041';
  IF n <> 1 THEN RAISE EXCEPTION 'T2 fail: general ve %/1 sede inactiva', n; END IF;

  -- Programa inactivo visible SOLO por select_admin
  SELECT count(*) INTO n FROM public.programas WHERE id IN ('f5555555-0000-4000-8000-000000000051', 'f5555555-0000-4000-8000-000000000052');
  IF n <> 2 THEN RAISE EXCEPTION 'T2 fail: general ve %/2 programas (incl. inactivo)', n; END IF;
END $$;

-- CRUD completo de catálogos por el general (transaccional, con auditoría)
DO $$
DECLARE
  v_depto uuid := 'f5555555-0000-4000-8000-000000000012';
  v_muni  uuid := 'f5555555-0000-4000-8000-000000000022';
  v_barrio uuid := 'f5555555-0000-4000-8000-000000000032';
  v_sede  uuid := 'f5555555-0000-4000-8000-000000000042';
  v_prog  uuid := 'f5555555-0000-4000-8000-000000000053';
  n int;
BEGIN
  -- departamento
  INSERT INTO public.departamentos (id, country_id, name) VALUES (v_depto, 'f5555555-0000-4000-8000-000000000001', 'RLS-TmpDepto');
  UPDATE public.departamentos SET name = 'RLS-TmpDepto2' WHERE id = v_depto;
  SELECT count(*) INTO n FROM public.departamentos WHERE id = v_depto;
  IF n <> 1 THEN RAISE EXCEPTION 'T2 fail: departamento temporal no visible'; END IF;
  DELETE FROM public.departamentos WHERE id = v_depto;

  -- municipio
  INSERT INTO public.municipios (id, departamento_id, name) VALUES (v_muni, 'f5555555-0000-4000-8000-000000000011', 'RLS-TmpMuni');
  UPDATE public.municipios SET name = 'RLS-TmpMuni2' WHERE id = v_muni;
  DELETE FROM public.municipios WHERE id = v_muni;

  -- barrio
  INSERT INTO public.barrios (id, municipio_id, name) VALUES (v_barrio, 'f5555555-0000-4000-8000-000000000021', 'RLS-TmpBarrio');
  UPDATE public.barrios SET name = 'RLS-TmpBarrio2' WHERE id = v_barrio;
  DELETE FROM public.barrios WHERE id = v_barrio;

  -- sede
  INSERT INTO public.sedes (id, municipio_id, name, is_active) VALUES (v_sede, 'f5555555-0000-4000-8000-000000000021', 'RLS-TmpSede', true);
  UPDATE public.sedes SET is_active = false WHERE id = v_sede;
  -- inactiva aún visible para el general
  SELECT count(*) INTO n FROM public.sedes WHERE id = v_sede;
  IF n <> 1 THEN RAISE EXCEPTION 'T2 fail: sede temporal inactiva no visible al general'; END IF;
  DELETE FROM public.sedes WHERE id = v_sede;

  -- programa
  INSERT INTO public.programas (id, name, description, is_active) VALUES (v_prog, 'RLS-TmpProg', NULL, true);
  UPDATE public.programas SET is_active = false WHERE id = v_prog;
  DELETE FROM public.programas WHERE id = v_prog;

  -- la sede inactiva del fixture NO se puede borrar solo borrando sedes:
  -- (la verificamos en T3/T4); aquí confirmamos que el general puede desactivar la del fixture
  UPDATE public.sedes SET is_active = false WHERE id = 'f5555555-0000-4000-8000-000000000041';
END $$;

RESET ROLE;

-- ============================================================
-- T3. COORDINADOR_PAIS: no escribe catálogos, sí lee
-- ============================================================
SET LOCAL request.jwt.claims = '{"sub":"f0000000-0000-4000-8000-000000000002","role":"authenticated"}';
SET LOCAL role authenticated;

DO $$
DECLARE n int;
DECLARE r public.user_role;
BEGIN
  SELECT public.user_role() INTO r;
  IF r <> 'COORDINADOR_PAIS' THEN RAISE EXCEPTION 'T3 fail: rol %', r; END IF;

  -- lee catálogos (policies de SELECT para authenticated)
  SELECT count(*) INTO n FROM public.departamentos WHERE id = 'f5555555-0000-4000-8000-000000000011';
  IF n <> 1 THEN RAISE EXCEPTION 'T3 fail: pais no lee departamentos'; END IF;

  SELECT count(*) INTO n FROM public.municipios WHERE id = 'f5555555-0000-4000-8000-000000000021';
  IF n <> 1 THEN RAISE EXCEPTION 'T3 fail: pais no lee municipios'; END IF;

  SELECT count(*) INTO n FROM public.barrios WHERE id = 'f5555555-0000-4000-8000-000000000031';
  IF n <> 1 THEN RAISE EXCEPTION 'T3 fail: pais no lee barrios'; END IF;

  -- no ve registros inactivos (solo select básica -> is_active = true)
  SELECT count(*) INTO n FROM public.sedes WHERE id = 'f5555555-0000-4000-8000-000000000041';
  IF n <> 0 THEN RAISE EXCEPTION 'T3 fail: pais ve sede inactiva'; END IF;

  SELECT count(*) INTO n FROM public.programas WHERE id = 'f5555555-0000-4000-8000-000000000052';
  IF n <> 0 THEN RAISE EXCEPTION 'T3 fail: pais ve programa inactivo'; END IF;
END $$;

-- Intentos de escritura: deben fallar
DO $$
DECLARE n int;
BEGIN
  -- INSERT rechazado por RLS (sin WITH CHECK que pase)
  BEGIN
    INSERT INTO public.municipios (id, departamento_id, name)
    VALUES ('f5555555-0000-4000-8000-000000000099', 'f5555555-0000-4000-8000-000000000011', 'RLS-X');
    RAISE EXCEPTION 'T3 fail: pais pudo insertar municipio';
  EXCEPTION
    WHEN OTHERS THEN
      IF SQLERRM NOT LIKE '%row-level security%' AND SQLERRM NOT LIKE '%permission denied%'
         AND SQLERRM NOT LIKE '%insufficient_privilege%' THEN RAISE; END IF;
  END;

  -- UPDATE/DELETE: sin policy de escritura para pais -> 0 filas afectadas
  UPDATE public.departamentos
  SET name = 'RLS-Hackeado'
  WHERE id = 'f5555555-0000-4000-8000-000000000011';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'T3 fail: pais editó departamento (%)', n; END IF;

  DELETE FROM public.barrios WHERE id = 'f5555555-0000-4000-8000-000000000031';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'T3 fail: pais borró barrio (%)', n; END IF;

  UPDATE public.sedes SET is_active = true WHERE id = 'f5555555-0000-4000-8000-000000000041';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'T3 fail: pais editó sede (%)', n; END IF;

  UPDATE public.programas SET is_active = true WHERE id = 'f5555555-0000-4000-8000-000000000052';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'T3 fail: pais editó programa (%)', n; END IF;
END $$;

RESET ROLE;

-- ============================================================
-- T4. TUTOR_GRUPO: tampoco escribe, sin visibilidad admin
-- ============================================================
SET LOCAL request.jwt.claims = '{"sub":"f0000000-0000-4000-8000-000000000004","role":"authenticated"}';
SET LOCAL role authenticated;

DO $$
DECLARE n int;
DECLARE r public.user_role;
BEGIN
  SELECT public.user_role() INTO r;
  IF r <> 'TUTOR_GRUPO' THEN RAISE EXCEPTION 'T4 fail: rol %', r; END IF;

  -- lee catálogos
  SELECT count(*) INTO n FROM public.departamentos WHERE id = 'f5555555-0000-4000-8000-000000000011';
  IF n <> 1 THEN RAISE EXCEPTION 'T4 fail: tutor no lee departamentos'; END IF;

  -- no ve sede inactiva ni programa inactivo
  SELECT count(*) INTO n FROM public.sedes WHERE id = 'f5555555-0000-4000-8000-000000000041';
  IF n <> 0 THEN RAISE EXCEPTION 'T4 fail: tutor ve sede inactiva'; END IF;

  SELECT count(*) INTO n FROM public.programas WHERE id = 'f5555555-0000-4000-8000-000000000052';
  IF n <> 0 THEN RAISE EXCEPTION 'T4 fail: tutor ve programa inactivo'; END IF;
END $$;

DO $$
DECLARE n int;
BEGIN
  BEGIN
    INSERT INTO public.departamentos (id, country_id, name)
    VALUES ('f5555555-0000-4000-8000-000000000099', 'f5555555-0000-4000-8000-000000000001', 'RLS-X');
    RAISE EXCEPTION 'T4 fail: tutor pudo insertar departamento';
  EXCEPTION
    WHEN OTHERS THEN
      IF SQLERRM NOT LIKE '%row-level security%' AND SQLERRM NOT LIKE '%permission denied%'
         AND SQLERRM NOT LIKE '%insufficient_privilege%' THEN RAISE; END IF;
  END;

  UPDATE public.sedes SET name = 'RLS-Hackeado' WHERE id = 'f5555555-0000-4000-8000-000000000041';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'T4 fail: tutor editó sede (%)', n; END IF;
END $$;

RESET ROLE;

-- ============================================================
-- Cleanup
-- ============================================================
ALTER TABLE public.audit_log DISABLE TRIGGER trg_audit_no_update;
DELETE FROM public.audit_log
WHERE actor_user_id IN (
  'f0000000-0000-4000-8000-000000000001',
  'f0000000-0000-4000-8000-000000000002',
  'f0000000-0000-4000-8000-000000000004'
);
ALTER TABLE public.audit_log ENABLE TRIGGER trg_audit_no_update;

DELETE FROM public.active_context WHERE user_id IN (
  'f0000000-0000-4000-8000-000000000001',
  'f0000000-0000-4000-8000-000000000002',
  'f0000000-0000-4000-8000-000000000004'
);

DELETE FROM public.memberships WHERE user_id IN (
  'f0000000-0000-4000-8000-000000000001',
  'f0000000-0000-4000-8000-000000000002',
  'f0000000-0000-4000-8000-000000000004'
);

DELETE FROM public.perfiles WHERE id IN (
  'f0000000-0000-4000-8000-000000000001',
  'f0000000-0000-4000-8000-000000000002',
  'f0000000-0000-4000-8000-000000000004'
);

DELETE FROM public.sedes WHERE id IN ('f5555555-0000-4000-8000-000000000041', 'f5555555-0000-4000-8000-000000000042');
DELETE FROM public.programas WHERE id IN (
  'f5555555-0000-4000-8000-000000000051',
  'f5555555-0000-4000-8000-000000000052',
  'f5555555-0000-4000-8000-000000000053'
);
DELETE FROM public.barrios WHERE id IN ('f5555555-0000-4000-8000-000000000031', 'f5555555-0000-4000-8000-000000000032');
DELETE FROM public.municipios WHERE id IN ('f5555555-0000-4000-8000-000000000021', 'f5555555-0000-4000-8000-000000000022');
DELETE FROM public.departamentos WHERE id IN ('f5555555-0000-4000-8000-000000000011', 'f5555555-0000-4000-8000-000000000012');
DELETE FROM public.countries WHERE id = 'f5555555-0000-4000-8000-000000000001';

SELECT 'RLS_CATALOGOS_TESTS_PASS' AS result;