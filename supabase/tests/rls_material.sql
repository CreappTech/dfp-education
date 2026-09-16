-- ============================================================
-- RLS gate: Módulo Inventario de Recursos Didácticos (00031)
--
-- Verifica las reglas críticas del módulo con roles simulados
-- (mismo patrón que rls_grupos.sql):
--
--   1. Trigger set_estado_inventario: pendiente → parcial →
--      completo según cantidades; fecha_recepcion se fija.
--   2. COORDINADOR_GENERAL crea módulo/material/inventario con
--      INSERT ... RETURNING y lo vuelve a ver (regresión 00026).
--   3. COORDINADOR_PROGRAMA solo ve y crea en su programa.
--   4. COORDINADOR_SEDE solo gestiona inventario de sus sedes.
--   5. Tutor con asignación vigente registra distribución a un
--      alumno activo de su grupo (misma sede+programa).
--   6. Tutor SIN asignación vigente (o expirada) no registra.
--   7. Tutor de otro programa no ve ni registra material ajeno.
--
-- Cómo correrlo (una sola transacción; aborta si algo falla):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f rls_material.sql
-- ============================================================

-- 0. Fixtures (runner/owner, sin RLS de por medio) ------------------
INSERT INTO public.countries (id, name, code)
VALUES ('f6666666-0000-4000-8000-000000000301', 'RLS-MatPais', 'RMP')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.departamentos (id, country_id, name)
VALUES ('f6666666-0000-4000-8000-000000000311', 'f6666666-0000-4000-8000-000000000301', 'RLS-MatDepto')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.municipios (id, departamento_id, name)
VALUES ('f6666666-0000-4000-8000-000000000321', 'f6666666-0000-4000-8000-000000000311', 'RLS-MatMuni')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.sedes (id, municipio_id, barrio, name, address, is_active)
VALUES ('f6666666-0000-4000-8000-000000000341', 'f6666666-0000-4000-8000-000000000321',
        'RLS-MatBarrio1', 'RLS-MatSede1', NULL, true),
       ('f6666666-0000-4000-8000-000000000342', 'f6666666-0000-4000-8000-000000000321',
        'RLS-MatBarrio2', 'RLS-MatSede2', NULL, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.programas (id, name, description, is_active)
VALUES ('f6666666-0000-4000-8000-000000000351', 'RLS-MatProgA', NULL, true),
       ('f6666666-0000-4000-8000-000000000352', 'RLS-MatProgB', NULL, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.sede_programas (sede_id, programa_id)
VALUES ('f6666666-0000-4000-8000-000000000341', 'f6666666-0000-4000-8000-000000000351'),
       ('f6666666-0000-4000-8000-000000000341', 'f6666666-0000-4000-8000-000000000352'),
       ('f6666666-0000-4000-8000-000000000342', 'f6666666-0000-4000-8000-000000000352')
ON CONFLICT DO NOTHING;

-- Perfiles y membresías (roles simulados con contexto activo)
INSERT INTO public.perfiles (id, full_name, role)
VALUES
  ('f6666666-0000-4000-8000-000000000101', 'RLS Mat Coord A', 'TUTOR_GRUPO'),
  ('f6666666-0000-4000-8000-000000000102', 'RLS Mat General', 'TUTOR_GRUPO'),
  ('f6666666-0000-4000-8000-000000000103', 'RLS Mat Coord Sede', 'TUTOR_GRUPO'),
  ('f6666666-0000-4000-8000-000000000104', 'RLS Mat Tutor', 'TUTOR_GRUPO'),
  ('f6666666-0000-4000-8000-000000000105', 'RLS Mat Tutor B', 'TUTOR_GRUPO')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.memberships (id, user_id, role, sede_id, programa_id, is_active, estado_asignacion)
VALUES
  ('f7777777-0000-4000-8000-000000000101', 'f6666666-0000-4000-8000-000000000101',
   'COORDINADOR_PROGRAMA', NULL, 'f6666666-0000-4000-8000-000000000351', true, 'asignado'),
  ('f7777777-0000-4000-8000-000000000102', 'f6666666-0000-4000-8000-000000000102',
   'COORDINADOR_GENERAL', NULL, NULL, true, 'asignado'),
  ('f7777777-0000-4000-8000-000000000103', 'f6666666-0000-4000-8000-000000000103',
   'COORDINADOR_SEDE', 'f6666666-0000-4000-8000-000000000341', NULL, true, 'asignado'),
  ('f7777777-0000-4000-8000-000000000104', 'f6666666-0000-4000-8000-000000000104',
   'TUTOR_GRUPO', 'f6666666-0000-4000-8000-000000000341', NULL, true, 'asignado'),
  ('f7777777-0000-4000-8000-000000000105', 'f6666666-0000-4000-8000-000000000105',
   'TUTOR_GRUPO', 'f6666666-0000-4000-8000-000000000342', NULL, true, 'asignado')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.active_context (user_id, membership_id)
VALUES
  ('f6666666-0000-4000-8000-000000000101', 'f7777777-0000-4000-8000-000000000101'),
  ('f6666666-0000-4000-8000-000000000102', 'f7777777-0000-4000-8000-000000000102'),
  ('f6666666-0000-4000-8000-000000000103', 'f7777777-0000-4000-8000-000000000103'),
  ('f6666666-0000-4000-8000-000000000104', 'f7777777-0000-4000-8000-000000000104'),
  ('f6666666-0000-4000-8000-000000000105', 'f7777777-0000-4000-8000-000000000105')
ON CONFLICT (user_id) DO UPDATE SET membership_id = EXCLUDED.membership_id;

-- Alumno materializado (programa A, sede 1)
INSERT INTO public.solicitudes
  (id, nombres, apellidos, fecha_nacimiento, menor_edad, tipo_documento,
   numero_documento, sexo, programa_id, sede_id, estado, via)
VALUES
  ('f8888888-0000-4000-8000-000000000001', 'RLS', 'MatAlumno', '2010-01-01', true,
   'TI', '9990031', 'M', 'f6666666-0000-4000-8000-000000000351',
   'f6666666-0000-4000-8000-000000000341', 'confirmado', 'publica')
ON CONFLICT (id) DO NOTHING;

-- Grupo (programa A, sede 1) + asignación vigente del TUTOR + membresía del alumno
INSERT INTO public.grupos (id, nombre, programa_id, sede_id, estado, creado_por)
VALUES ('f6666666-0000-4000-8000-000000006001', 'RLS-MatGrupo',
        'f6666666-0000-4000-8000-000000000351',
        'f6666666-0000-4000-8000-000000000341', 'activo',
        'f6666666-0000-4000-8000-000000000102')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.grupo_tutor_asignaciones (id, grupo_id, tutor_id, fecha_inicio, fecha_fin, motivo, asignado_por)
VALUES ('f6666666-0000-4000-8000-000000006101', 'f6666666-0000-4000-8000-000000006001',
        'f6666666-0000-4000-8000-000000000104', CURRENT_DATE::date, NULL,
        'rotacion_programada', 'f6666666-0000-4000-8000-000000000102')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.grupo_alumnos (id, grupo_id, alumno_id, registrado_por)
VALUES ('f6666666-0000-4000-8000-000000006201', 'f6666666-0000-4000-8000-000000006001',
        (SELECT id FROM public.alumnos WHERE solicitud_id = 'f8888888-0000-4000-8000-000000000001'),
        'f6666666-0000-4000-8000-000000000102')
ON CONFLICT (id) DO NOTHING;

-- Módulos y materiales (A y B)
INSERT INTO public.modulos (id, programa_id, nombre, descripcion, orden, activo, creado_por)
VALUES ('f6666666-0000-4000-8000-000000005101', 'f6666666-0000-4000-8000-000000000351',
        'RLS-MatModA1', NULL, 1, true, 'f6666666-0000-4000-8000-000000000102'),
       ('f6666666-0000-4000-8000-000000005102', 'f6666666-0000-4000-8000-000000000352',
        'RLS-MatModB1', NULL, 1, true, 'f6666666-0000-4000-8000-000000000102')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.materiales (id, modulo_id, nombre, descripcion, unidad, activo, creado_por)
VALUES ('f6666666-0000-4000-8000-000000005201', 'f6666666-0000-4000-8000-000000005101',
        'RLS-MatMatA1a', NULL, 'pieza', true, 'f6666666-0000-4000-8000-000000000102'),
       ('f6666666-0000-4000-8000-000000005202', 'f6666666-0000-4000-8000-000000005102',
        'RLS-MatMatB1a', NULL, 'kit', true, 'f6666666-0000-4000-8000-000000000102')
ON CONFLICT (id) DO NOTHING;

-- Inventario B (sede 2) creado por el runner: solo para pruebas negativas
INSERT INTO public.inventario_sede (id, material_id, sede_id, cantidad_solicitada, cantidad_recibida, solicitado_por)
VALUES ('f6666666-0000-4000-8000-000000005302', 'f6666666-0000-4000-8000-000000005202',
        'f6666666-0000-4000-8000-000000000342', 5, NULL,
        'f6666666-0000-4000-8000-000000000102')
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- 1. Trigger estado de inventario (pendiente → parcial → completo)
-- ============================================================
DO $$
DECLARE
  v_inv uuid := 'f6666666-0000-4000-8000-000000005302';
  v_est text;
BEGIN
  SELECT estado INTO v_est FROM public.inventario_sede WHERE id = v_inv;
  IF v_est <> 'pendiente' THEN
    RAISE EXCEPTION 'inventario nuevo con recibida NULL debió quedar pendiente, quedó %', v_est;
  END IF;

  UPDATE public.inventario_sede SET cantidad_recibida = 3 WHERE id = v_inv;
  SELECT estado INTO v_est FROM public.inventario_sede WHERE id = v_inv;
  IF v_est <> 'parcial' THEN
    RAISE EXCEPTION 'recibida(3) < solicitada(5) debió quedar parcial, quedó %', v_est;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.inventario_sede WHERE id = v_inv AND fecha_recepcion IS NOT NULL) THEN
    RAISE EXCEPTION 'fecha_recepcion debió fijarse al recibir por primera vez';
  END IF;

  UPDATE public.inventario_sede SET cantidad_recibida = 9 WHERE id = v_inv;
  SELECT estado INTO v_est FROM public.inventario_sede WHERE id = v_inv;
  IF v_est <> 'completo' THEN
    RAISE EXCEPTION 'recibida(9) >= solicitada(5) debió quedar completo, quedó %', v_est;
  END IF;
END $$;

-- ============================================================
-- 2. COORDINADOR_GENERAL: ciclo completo con INSERT...RETURNING
-- ============================================================
DELETE FROM public.modulos WHERE id = 'f6666666-0000-4000-8000-000000009101';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f6666666-0000-4000-8000-000000000102"}', true);
DO $$
DECLARE
  v_modulo uuid;
  v_material uuid;
  v_inv uuid;
  v_est text;
BEGIN
  INSERT INTO public.modulos (id, programa_id, nombre, orden, creado_por)
  VALUES ('f6666666-0000-4000-8000-000000009101', 'f6666666-0000-4000-8000-000000000351',
          'RLS-MatModGen', 2, 'f6666666-0000-4000-8000-000000000102')
  RETURNING id INTO v_modulo;
  IF v_modulo IS NULL THEN RAISE EXCEPTION 'GENERAL no pudo crear el módulo (RETURNING)'; END IF;

  INSERT INTO public.materiales (modulo_id, nombre, unidad, creado_por)
  VALUES (v_modulo, 'RLS-MatMatGen', 'pieza', 'f6666666-0000-4000-8000-000000000102')
  RETURNING id INTO v_material;

  INSERT INTO public.inventario_sede (material_id, sede_id, cantidad_solicitada, solicitado_por)
  VALUES (v_material, 'f6666666-0000-4000-8000-000000000341', 10,
          'f6666666-0000-4000-8000-000000000102')
  RETURNING id INTO v_inv;

  -- el trigger corrió sobre una fila insertada por RLS
  SELECT estado INTO v_est FROM public.inventario_sede WHERE id = v_inv;
  IF v_est <> 'pendiente' THEN RAISE EXCEPTION 'GENERAL: inventario nuevo debió quedar pendiente'; END IF;

  -- regresión 00026: la fila recién insertada se puede volver a SELECTear
  IF NOT EXISTS (SELECT 1 FROM public.modulos WHERE id = v_modulo) THEN
    RAISE EXCEPTION 'GENERAL no puede volver a ver su módulo recién creado';
  END IF;
END $$;
RESET ROLE;

-- ============================================================
-- 3. COORDINADOR_PROGRAMA: solo su programa
-- ============================================================
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f6666666-0000-4000-8000-000000000101"}', true);
DO $$
DECLARE
  v_modulo uuid;
  v_modB int;
  v_matA int;
  v_matB int;
BEGIN
  -- puede ver su módulo y su material, NO los del programa B
  SELECT id INTO v_modulo FROM public.modulos WHERE id = 'f6666666-0000-4000-8000-000000005101';
  IF v_modulo IS NULL THEN RAISE EXCEPTION 'PROGRAMA A no ve su propio módulo'; END IF;

  SELECT count(*) INTO v_modB FROM public.modulos WHERE id = 'f6666666-0000-4000-8000-000000005102';
  IF v_modB <> 0 THEN RAISE EXCEPTION 'PROGRAMA A ve módulos del programa B (C3)'; END IF;

  SELECT count(*) INTO v_matA FROM public.materiales WHERE id = 'f6666666-0000-4000-8000-000000005201';
  IF v_matA <> 1 THEN RAISE EXCEPTION 'PROGRAMA A no ve su material'; END IF;

  SELECT count(*) INTO v_matB FROM public.materiales WHERE id = 'f6666666-0000-4000-8000-000000005202';
  IF v_matB <> 0 THEN RAISE EXCEPTION 'PROGRAMA A ve materiales del programa B'; END IF;

  -- puede crear un módulo en SU programa (RETURNING + relectura)
  INSERT INTO public.modulos (id, programa_id, nombre, orden, creado_por)
  VALUES ('f6666666-0000-4000-8000-000000009201', 'f6666666-0000-4000-8000-000000000351',
          'RLS-MatModAPropio', 3, 'f6666666-0000-4000-8000-000000000101')
  RETURNING id INTO v_modulo;
  IF v_modulo IS NULL OR NOT EXISTS (SELECT 1 FROM public.modulos WHERE id = v_modulo) THEN
    RAISE EXCEPTION 'PROGRAMA A no pudo crear/ver su módulo (RETURNING)';
  END IF;

  -- NO puede crear módulos en el programa B
  BEGIN
    INSERT INTO public.modulos (id, programa_id, nombre, orden, creado_por)
    VALUES ('f6666666-0000-4000-8000-000000009202', 'f6666666-0000-4000-8000-000000000352',
            'RLS-MatModBAjeno', 1, 'f6666666-0000-4000-8000-000000000101');
    RAISE EXCEPTION 'COORDINADOR_PROGRAMA creó un módulo en un programa ajeno';
  EXCEPTION WHEN insufficient_privilege OR sqlstate '42501' THEN
    NULL;
  END;
END $$;
RESET ROLE;

-- ============================================================
-- 4. COORDINADOR_SEDE: solo sus sedes
-- ============================================================
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f6666666-0000-4000-8000-000000000103"}', true);
DO $$
DECLARE
  v_inv uuid;
  v_cuenta int;
BEGIN
  -- puede registrar inventario del material A en SU sede
  INSERT INTO public.inventario_sede (material_id, sede_id, cantidad_solicitada, solicitado_por)
  VALUES ('f6666666-0000-4000-8000-000000005201', 'f6666666-0000-4000-8000-000000000341', 20,
          'f6666666-0000-4000-8000-000000000103')
  RETURNING id INTO v_inv;
  IF v_inv IS NULL THEN RAISE EXCEPTION 'COORDINADOR_SEDE no pudo registrar inventario en su sede'; END IF;

  -- y recibir material (UPDATE en alcance)
  UPDATE public.inventario_sede SET cantidad_recibida = 20 WHERE id = v_inv;
  IF NOT EXISTS (SELECT 1 FROM public.inventario_sede WHERE id = v_inv AND estado = 'completo') THEN
    RAISE EXCEPTION 'COORDINADOR_SEDE no pudo recibir material (estado no quedó completo)';
  END IF;

  -- NO puede registrar inventario en una sede ajena
  BEGIN
    INSERT INTO public.inventario_sede (material_id, sede_id, cantidad_solicitada, solicitado_por)
    VALUES ('f6666666-0000-4000-8000-000000005201', 'f6666666-0000-4000-8000-000000000342', 20,
            'f6666666-0000-4000-8000-000000000103');
    RAISE EXCEPTION 'COORDINADOR_SEDE registró inventario en una sede ajena';
  EXCEPTION WHEN insufficient_privilege OR sqlstate '42501' THEN
    NULL;
  END;

  -- NO ve el inventario B (sede 2 ajena)
  SELECT count(*) INTO v_cuenta FROM public.inventario_sede WHERE id = 'f6666666-0000-4000-8000-000000005302';
  IF v_cuenta <> 0 THEN RAISE EXCEPTION 'COORDINADOR_SEDE ve inventario de otra sede'; END IF;
END $$;
RESET ROLE;

-- ============================================================
-- 5. Tutor con asignación vigente: distribuye a su alumno
-- ============================================================
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f6666666-0000-4000-8000-000000000104"}', true);
DO $$
DECLARE
  v_alumno uuid := (SELECT id FROM public.alumnos WHERE solicitud_id = 'f8888888-0000-4000-8000-000000000001');
  v_inv uuid;
  v_fecha_actual date := CURRENT_DATE;
BEGIN
  SELECT id INTO v_inv FROM public.inventario_sede
  WHERE material_id = 'f6666666-0000-4000-8000-000000005201'
    AND sede_id = 'f6666666-0000-4000-8000-000000000341';
  IF v_inv IS NULL THEN RAISE EXCEPTION 'fixture: falta inventario A1a@sede1 para el tutor'; END IF;

  -- puede registrar la entrega (upsert por alumno)
  INSERT INTO public.distribucion_alumno (inventario_sede_id, alumno_id, entregado, fecha_entrega, registrado_por)
  VALUES (v_inv, v_alumno, true, v_fecha_actual, 'f6666666-0000-4000-8000-000000000104')
  ON CONFLICT (inventario_sede_id, alumno_id) DO UPDATE SET entregado = EXCLUDED.entregado;

  -- y puede volver a leerla (política distribucion_select)
  IF NOT EXISTS (
    SELECT 1 FROM public.distribucion_alumno
    WHERE inventario_sede_id = v_inv AND alumno_id = v_alumno AND entregado
  ) THEN
    RAISE EXCEPTION 'tutor no pudo leer su propia distribución';
  END IF;

  -- marca "no entregado" con motivo → la fila se actualiza (RN distribución)
  UPDATE public.distribucion_alumno
  SET entregado = false, fecha_entrega = NULL, motivo_no_entrega = 'ausente'
  WHERE inventario_sede_id = v_inv AND alumno_id = v_alumno;

  -- NO puede distribuir el material B (sede/programa ajeno)
  BEGIN
    INSERT INTO public.distribucion_alumno (inventario_sede_id, alumno_id, entregado, registrado_por)
    VALUES ('f6666666-0000-4000-8000-000000005302', v_alumno, false,
            'f6666666-0000-4000-8000-000000000104');
    RAISE EXCEPTION 'tutor distribuyó un material de otro programa/sede';
  EXCEPTION WHEN insufficient_privilege OR sqlstate '42501' THEN
    NULL;
  END;
END $$;
RESET ROLE;

-- ============================================================
-- 6. Tutor SIN asignación vigente no distribuye
--    (y tutor B no ve ni toca material de programa A)
-- ============================================================
-- Expirar la asignación del TUTOR (fecha_fin = ayer)
UPDATE public.grupo_tutor_asignaciones
SET fecha_fin = (CURRENT_DATE - 1)::date
WHERE id = 'f6666666-0000-4000-8000-000000006101';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f6666666-0000-4000-8000-000000000104"}', true);
DO $$
DECLARE
  v_alumno uuid := (SELECT id FROM public.alumnos WHERE solicitud_id = 'f8888888-0000-4000-8000-000000000001');
  v_inv uuid;
BEGIN
  SELECT id INTO v_inv FROM public.inventario_sede
  WHERE material_id = 'f6666666-0000-4000-8000-000000005201'
    AND sede_id = 'f6666666-0000-4000-8000-000000000341';
  BEGIN
    INSERT INTO public.distribucion_alumno (inventario_sede_id, alumno_id, entregado, registrado_por)
    VALUES (v_inv, v_alumno, true, 'f6666666-0000-4000-8000-000000000104');
    RAISE EXCEPTION 'tutor con fecha_fin anterior pudo distribuir (RN tutor vigente)';
  EXCEPTION WHEN insufficient_privilege OR sqlstate '42501' THEN
    NULL;
  END;
END $$;
RESET ROLE;

-- Restaurar la asignación vigente del TUTOR
UPDATE public.grupo_tutor_asignaciones
SET fecha_fin = NULL
WHERE id = 'f6666666-0000-4000-8000-000000006101';

-- Tutor B (sin grupos): no ve módulos ni material de A
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f6666666-0000-4000-8000-000000000105"}', true);
DO $$
DECLARE
  v_modA int;
  v_matA int;
BEGIN
  SELECT count(*) INTO v_modA FROM public.modulos WHERE id = 'f6666666-0000-4000-8000-000000005101';
  IF v_modA <> 0 THEN RAISE EXCEPTION 'tutor B ve módulos del programa A'; END IF;
  SELECT count(*) INTO v_matA FROM public.materiales WHERE id = 'f6666666-0000-4000-8000-000000005201';
  IF v_matA <> 0 THEN RAISE EXCEPTION 'tutor B ve materiales del programa A'; END IF;
END $$;
RESET ROLE;

-- ============================================================
-- Limpieza mínima de fixtures dinámicos (permite re-ejecutar)
-- ============================================================
UPDATE public.grupo_tutor_asignaciones
SET fecha_fin = NULL
WHERE id = 'f6666666-0000-4000-8000-000000006101';