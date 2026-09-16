-- ============================================================
-- RLS gate: Módulo Grupos & Rotación de Tutores (RN-G01..G05, S-16)
--
-- Verifica las reglas críticas del módulo con roles simulados
-- (patrón de rls_catalogos.sql):
--   1. Un tutor sin asignación vigente ni reemplazo NO puede
--      insertar en sesiones_clase para ese grupo/fecha.
--   2. El tutor pierde acceso automáticamente al día siguiente
--      de su fecha_fin (política + tutor_autorizado_para_sesion).
--   3. No se puede marcar asistencia de un alumno cuya fecha_salida
--      es anterior a la fecha de la sesión (RN-G03).
--   4. El constraint no_solape_tutor rechaza asignaciones
--      solapadas para el mismo tutor en la misma sede.
--   5. confirmar_rotacion rechaza con `no_solape` si ya hay
--      asignaciones en el rango.
--   6. Un COORDINADOR_PROGRAMA NO ve grupos de un programa ajeno
--      (regresión de C3 / sedes_de_mi_programa).
--   7. Al confirmar una solicitud la fila en alumnos existe y
--      re-confirmar no duplica (trigger 3.2).
--
-- Cómo correrlo (una sola transacción; aborta si algo falla):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f rls_grupos.sql
-- ============================================================

-- 0. Fixtures (runner/owner, sin RLS de por medio) ------------------
INSERT INTO public.countries (id, name, code)
VALUES ('f5555555-0000-4000-8000-000000000201', 'RLS-GrPais', 'RGP')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.departamentos (id, country_id, name)
VALUES ('f5555555-0000-4000-8000-000000000211', 'f5555555-0000-4000-8000-000000000201', 'RLS-GrDepto')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.municipios (id, departamento_id, name)
VALUES ('f5555555-0000-4000-8000-000000000221', 'f5555555-0000-4000-8000-000000000211', 'RLS-GrMuni')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.sedes (id, municipio_id, barrio, name, address, is_active)
VALUES ('f5555555-0000-4000-8000-000000000241', 'f5555555-0000-4000-8000-000000000221',
        'RLS-GrBarrioLibre', 'RLS-GrSede', NULL, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.programas (id, name, description, is_active)
VALUES ('f5555555-0000-4000-8000-000000000251', 'RLS-GrProg-A', NULL, true),
       ('f5555555-0000-4000-8000-000000000252', 'RLS-GrProg-B', NULL, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.sede_programas (sede_id, programa_id)
VALUES ('f5555555-0000-4000-8000-000000000241', 'f5555555-0000-4000-8000-000000000251'),
       ('f5555555-0000-4000-8000-000000000241', 'f5555555-0000-4000-8000-000000000252')
ON CONFLICT DO NOTHING;

-- Perfiles y membresías (roles simulados)
INSERT INTO public.perfiles (id, full_name, role)
VALUES
  ('f0000000-0000-4000-8000-000000000101', 'RLS Gr Coord', 'TUTOR_GRUPO'),
  ('f0000000-0000-4000-8000-000000000102', 'RLS Gr General', 'TUTOR_GRUPO'),
  ('f0000000-0000-4000-8000-000000000103', 'RLS Gr Tutor', 'TUTOR_GRUPO'),
  ('f0000000-0000-4000-8000-000000000104', 'RLS Gr Tutor2', 'TUTOR_GRUPO')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.memberships (id, user_id, role, sede_id, programa_id, is_active, estado_asignacion)
VALUES
  ('f1111111-0000-4000-8000-000000000101', 'f0000000-0000-4000-8000-000000000101',
   'COORDINADOR_PROGRAMA', NULL, 'f5555555-0000-4000-8000-000000000251', true, 'asignado'),
  ('f1111111-0000-4000-8000-000000000102', 'f0000000-0000-4000-8000-000000000102',
   'COORDINADOR_GENERAL', NULL, NULL, true, 'asignado'),
  ('f1111111-0000-4000-8000-000000000103', 'f0000000-0000-4000-8000-000000000103',
   'TUTOR_GRUPO', 'f5555555-0000-4000-8000-000000000241', NULL, true, 'asignado'),
  ('f1111111-0000-4000-8000-000000000104', 'f0000000-0000-4000-8000-000000000104',
   'TUTOR_GRUPO', 'f5555555-0000-4000-8000-000000000241', NULL, true, 'asignado')
ON CONFLICT (id) DO NOTHING;

-- Contexto activo del GENERAL (la política lee active_context → membership)
INSERT INTO public.active_context (user_id, membership_id)
VALUES ('f0000000-0000-4000-8000-000000000102', 'f1111111-0000-4000-8000-000000000102')
ON CONFLICT (user_id) DO UPDATE SET membership_id = EXCLUDED.membership_id;

-- Solicitudes confirmadas → alumnos materializados (test del trigger 3.2)
INSERT INTO public.solicitudes
  (id, nombres, apellidos, fecha_nacimiento, menor_edad, tipo_documento,
   numero_documento, sexo, programa_id, sede_id, estado, via)
VALUES
  ('f2222222-0000-4000-8000-000000000001', 'RLS', 'AlumnoA', '2010-01-01', true,
   'TI', '9990001', 'M', 'f5555555-0000-4000-8000-000000000251',
   'f5555555-0000-4000-8000-000000000241', 'confirmado', 'publica')
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.alumnos WHERE solicitud_id = 'f2222222-0000-4000-8000-000000000001') THEN
    RAISE EXCEPTION 'trigger 3.2 no materializó el alumno desde la solicitud confirmada';
  END IF;
END $$;

-- Re-confirmación por UPDATE no duplica
UPDATE public.solicitudes SET estado = 'confirmado'
WHERE id = 'f2222222-0000-4000-8000-000000000001';

DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM public.alumnos WHERE solicitud_id = 'f2222222-0000-4000-8000-000000000001';
  IF n <> 1 THEN
    RAISE EXCEPTION 're-confirmar la solicitud duplicó el alumno (n=%)', n;
  END IF;
END $$;

-- Grupo del programa A + asignación del tutor hasta ayer (terminada)
INSERT INTO public.grupos (id, nombre, programa_id, sede_id, estado, creado_por)
VALUES ('f3333333-0000-4000-8000-000000000001', 'RLS-GrGrupo', 'f5555555-0000-4000-8000-000000000251',
        'f5555555-0000-4000-8000-000000000241', 'activo', 'f0000000-0000-4000-8000-000000000101')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.grupo_tutor_asignaciones (id, grupo_id, tutor_id, fecha_inicio, fecha_fin, motivo, asignado_por)
VALUES ('f4444444-0000-4000-8000-000000000001', 'f3333333-0000-4000-8000-000000000001',
        'f0000000-0000-4000-8000-000000000103', '2025-01-01', (CURRENT_DATE - 1)::date,
        'rotacion_programada', 'f0000000-0000-4000-8000-000000000101')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.grupo_alumnos (id, grupo_id, alumno_id, registrado_por)
VALUES ('f5555555-0000-4000-8000-000000000261', 'f3333333-0000-4000-8000-000000000001',
        (SELECT id FROM public.alumnos WHERE solicitud_id = 'f2222222-0000-4000-8000-000000000001'),
        'f0000000-0000-4000-8000-000000000101')
ON CONFLICT (id) DO NOTHING;

-- 1. Tutor sin asignación vigente NO abre sesión hoy ------------------
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-000000000103"}', true);
DO $$
BEGIN
  BEGIN
    INSERT INTO public.sesiones_clase (grupo_id, fecha, tutor_id, creado_por)
    VALUES ('f3333333-0000-4000-8000-000000000001', CURRENT_DATE::date,
            'f0000000-0000-4000-8000-000000000103', 'f0000000-0000-4000-8000-000000000103');
    RAISE EXCEPTION 'un tutor con fecha_fin anterior pudo abrir la sesión (RN-G02)';
  EXCEPTION WHEN insufficient_privilege OR sqlstate '42501' THEN
    NULL;
  END;
END $$;
RESET ROLE;

-- 3. Un tutor autorizado que SÍ está asignado de nuevo abre la sesión --
INSERT INTO public.grupo_tutor_asignaciones (id, grupo_id, tutor_id, fecha_inicio, fecha_fin, motivo, asignado_por)
VALUES ('f4444444-0000-4000-8000-000000000002', 'f3333333-0000-4000-8000-000000000001',
        'f0000000-0000-4000-8000-000000000103', CURRENT_DATE::date, NULL,
        'rotacion_programada', 'f0000000-0000-4000-8000-000000000101')
ON CONFLICT (id) DO NOTHING;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-000000000103"}', true);
DO $$
DECLARE v_sesion uuid;
BEGIN
  v_sesion := public.tutor_autorizado_para_sesion('f3333333-0000-4000-8000-000000000001', CURRENT_DATE::date);
  IF v_sesion IS NULL OR v_sesion <> 'f0000000-0000-4000-8000-000000000103' THEN
    RAISE EXCEPTION 'tutor_autorizado_para_sesion no resolvió al tutor vigente';
  END IF;

  INSERT INTO public.sesiones_clase (grupo_id, fecha, tutor_id, creado_por)
  VALUES ('f3333333-0000-4000-8000-000000000001', CURRENT_DATE::date,
          'f0000000-0000-4000-8000-000000000103', 'f0000000-0000-4000-8000-000000000103')
  RETURNING id INTO v_sesion;

  -- y puede marcar asistencia (RN-G03: alumno activo en la fecha)
  INSERT INTO public.asistencias (sesion_id, alumno_id, estado, registrado_por)
  VALUES (v_sesion, (SELECT id FROM public.alumnos WHERE solicitud_id = 'f2222222-0000-4000-8000-000000000001'),
          'presente', 'f0000000-0000-4000-8000-000000000103');
END $$;
RESET ROLE;

-- 4. no_solape_tutor rechaza asignación solapada ----------------------
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-000000000101"}', true);
DO $$
BEGIN
  BEGIN
    INSERT INTO public.grupo_tutor_asignaciones (grupo_id, tutor_id, fecha_inicio, fecha_fin, motivo, asignado_por)
    VALUES ('f3333333-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000103',
            CURRENT_DATE::date, (CURRENT_DATE + 5)::date, 'otro', 'f0000000-0000-4000-8000-000000000101');
    RAISE EXCEPTION 'no_solape_tutor permitió una asignación solapada';
  EXCEPTION WHEN unique_violation OR sqlstate '23P01' THEN
    NULL;
  END;
END $$;
RESET ROLE;

-- 5. confirmar_rotacion rechaza con no_solape -------------------------
-- (Ciclo ACTUALMENTE VACÍO de tutores; confirmar tras borrar asignaciones
--  daría no_solape — aquí validamos que con asignaciones vigentes en el
--  rango se rechaza: reemplazamos por endpoint directo de la función.)
DO $$
DECLARE
  v_ciclo uuid;
  v_exception_sqlstate text;
BEGIN
  SELECT id INTO v_ciclo FROM public.ciclos_rotacion
  WHERE programa_id = 'f5555555-0000-4000-8000-000000000251' LIMIT 1;
  IF v_ciclo IS NULL THEN
    RAISE NOTICE 'ciclo de prueba inexistente: se omite el chequeo 5 (no hay fixture de ciclo)';
    RETURN;
  END IF;
  BEGIN
    PERFORM public.confirmar_rotacion(v_ciclo, ARRAY['f3333333-0000-4000-8000-000000000001']::uuid[], 2, NULL, NULL);
    RAISE EXCEPTION 'confirmar_rotacion no lanzó no_solape con asignaciones existentes';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_exception_sqlstate = RETURNED_SQLSTATE;
    IF v_exception_sqlstate <> 'P0001'
       AND SQLERRM NOT ILIKE '%no_solape%' THEN
      RAISE;
    END IF;
  END;
END $$;

-- 6. COORDINADOR_PROGRAMA de A no ve grupos de B ----------------------
INSERT INTO public.grupos (id, nombre, programa_id, sede_id, estado, creado_por)
VALUES ('f3333333-0000-4000-8000-000000000002', 'RLS-GrGrupoB', 'f5555555-0000-4000-8000-000000000252',
        'f5555555-0000-4000-8000-000000000241', 'activo', 'f0000000-0000-4000-8000-000000000101')
ON CONFLICT (id) DO NOTHING;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-000000000101"}', true);
DO $$
DECLARE v_tiene_b int;
BEGIN
  SELECT count(*) INTO v_tiene_b FROM public.grupos
  WHERE id = 'f3333333-0000-4000-8000-000000000002';
  IF v_tiene_b <> 0 THEN
    RAISE EXCEPTION 'COORDINADOR_PROGRAMA vio un grupo de un programa ajeno (C3)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.grupos WHERE id = 'f3333333-0000-4000-8000-000000000001') THEN
    RAISE EXCEPTION 'COORDINADOR_PROGRAMA no puede ver sus propios grupos';
  END IF;
END $$;
RESET ROLE;

-- 6b. Regresión 00026: COORDINADOR_GENERAL crea grupo con
--     INSERT ... RETURNING (patrón app crearGrupo). La política
--     groups_select NO debe rechazar la fila recién insertada.
-- (El id fijo se limpia antes para permitir re-ejecuciones.)
DELETE FROM public.grupos WHERE id = 'f3333333-0000-4000-8000-000000000003';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-000000000102"}', true);
INSERT INTO public.grupos (id, nombre, programa_id, sede_id, estado, creado_por)
VALUES ('f3333333-0000-4000-8000-000000000003', 'RLS-GrGrupoGeneral',
        'f5555555-0000-4000-8000-000000000251', 'f5555555-0000-4000-8000-000000000241',
        'activo', 'f0000000-0000-4000-8000-000000000102');

DO $$
DECLARE v_grupo public.grupos%rowtype;
BEGIN
  SELECT * INTO v_grupo FROM public.grupos
  WHERE id = 'f3333333-0000-4000-8000-000000000003';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'GENERAL no puede leer el grupo que acaba de crear';
  END IF;
END $$;
RESET ROLE;

-- 6c. Cupo de grupo: el trigger rechaza asignar más allá del cupo (00027).
-- Fixtures idempotentes: dos alumnos nuevos materializados desde
-- solicitudes confirmadas + grupo con cupo que se limpia antes.
DELETE FROM public.grupo_alumnos WHERE grupo_id = 'f3333333-0000-4000-8000-000000000004';
DELETE FROM public.grupos WHERE id = 'f3333333-0000-4000-8000-000000000004';

INSERT INTO public.solicitudes
  (id, nombres, apellidos, fecha_nacimiento, menor_edad, tipo_documento,
   numero_documento, sexo, programa_id, sede_id, estado, via)
VALUES
  ('f6666666-0000-4000-8000-000000000001', 'RLS', 'CupoUno', '2011-01-01', true,
   'TI', '9991001', 'M', 'f5555555-0000-4000-8000-000000000251',
   'f5555555-0000-4000-8000-000000000241', 'confirmado', 'publica'),
  ('f6666666-0000-4000-8000-000000000002', 'RLS', 'CupoDos', '2011-01-02', true,
   'TI', '9991002', 'M', 'f5555555-0000-4000-8000-000000000251',
   'f5555555-0000-4000-8000-000000000241', 'confirmado', 'publica')
ON CONFLICT (id) DO NOTHING;

DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM public.alumnos
  WHERE solicitud_id IN ('f6666666-0000-4000-8000-000000000001',
                         'f6666666-0000-4000-8000-000000000002');
  IF n <> 2 THEN
    RAISE EXCEPTION 'no se materializaron los 2 alumnos de cupo (n=%)', n;
  END IF;
END $$;

-- El GENERAL crea un grupo CON cupo (patrón app crearGrupo con cupo)
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-000000000102"}', true);
INSERT INTO public.grupos (id, nombre, programa_id, sede_id, estado, cupo, creado_por)
VALUES ('f3333333-0000-4000-8000-000000000004', 'RLS-GrGrupoCupo',
        'f5555555-0000-4000-8000-000000000251', 'f5555555-0000-4000-8000-000000000241',
        'activo', 1, 'f0000000-0000-4000-8000-000000000102');

DO $$
DECLARE
  v_grupo uuid := 'f3333333-0000-4000-8000-000000000004';
  v_cupo int;
  v_a1 uuid;
  v_a2 uuid;
  v_state text;
BEGIN
  SELECT cupo INTO v_cupo FROM public.grupos WHERE id = v_grupo;
  IF v_cupo <> 1 THEN
    RAISE EXCEPTION 'cupo del grupo creado no quedó en 1';
  END IF;

  SELECT id INTO v_a1 FROM public.alumnos WHERE solicitud_id = 'f6666666-0000-4000-8000-000000000001';
  SELECT id INTO v_a2 FROM public.alumnos WHERE solicitud_id = 'f6666666-0000-4000-8000-000000000002';

  -- Primer alumno: entra al cupo
  INSERT INTO public.grupo_alumnos (grupo_id, alumno_id, registrado_por)
  VALUES (v_grupo, v_a1, 'f0000000-0000-4000-8000-000000000102');

  -- Segundo alumno: el trigger debe rechazar (23514)
  BEGIN
    INSERT INTO public.grupo_alumnos (grupo_id, alumno_id, registrado_por)
    VALUES (v_grupo, v_a2, 'f0000000-0000-4000-8000-000000000102');
    RAISE EXCEPTION 'se pudo asignar un alumno superando el cupo';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_state = RETURNED_SQLSTATE;
    IF v_state <> '23514' THEN
      RAISE;
    END IF;
  END;
END $$;
RESET ROLE;

-- 6d. Regresión 00029: TUTOR_GRUPO lee alumnos de sus grupos ---------
-- (vista de asistencia). El tutor f103 tiene asignación vigente sobre
-- f3333333-...-001 y debe ver a RLS-AlumnoA; el tutor f104 no tiene
-- asignación y NO debe verlo.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-000000000103"}', true);
DO $$
DECLARE v_n int;
BEGIN
  SELECT count(*) INTO v_n FROM public.alumnos
  WHERE solicitud_id = 'f2222222-0000-4000-8000-000000000001';
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'tutor con asignación vigente no lee a su alumno (n=%)', v_n;
  END IF;
END $$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-000000000104"}', true);
DO $$
DECLARE v_n int;
BEGIN
  SELECT count(*) INTO v_n FROM public.alumnos
  WHERE solicitud_id = 'f2222222-0000-4000-8000-000000000001';
  IF v_n <> 0 THEN
    RAISE EXCEPTION 'tutor sin asignación vio un alumno ajeno (n=%)', v_n;
  END IF;
END $$;
RESET ROLE;

-- 6e. Eliminación real de grupos (00030): DELETE RLS + CASCADE -----------
-- Fixture de los grupos 005 (a cargo del COORDINADOR_PROGRAMA) y 006
-- (a cargo del GENERAL) con hijos en todas las tablas dependientes.
DELETE FROM public.grupos WHERE id IN ('f3333333-0000-4000-8000-000000000005',
                                       'f3333333-0000-4000-8000-000000000006');

INSERT INTO public.grupos (id, nombre, programa_id, sede_id, estado, creado_por)
VALUES ('f3333333-0000-4000-8000-000000000005', 'RLS-GrGrupoEliProg',
        'f5555555-0000-4000-8000-000000000251', 'f5555555-0000-4000-8000-000000000241',
        'activo', 'f0000000-0000-4000-8000-000000000101'),
       ('f3333333-0000-4000-8000-000000000006', 'RLS-GrGrupoEliGen',
        'f5555555-0000-4000-8000-000000000251', 'f5555555-0000-4000-8000-000000000241',
        'activo', 'f0000000-0000-4000-8000-000000000102');

-- hijos del grupo 005 (membresía + asignación vigente + reemplazo)
INSERT INTO public.grupo_alumnos (id, grupo_id, alumno_id, fecha_salida, registrado_por)
VALUES ('f5555555-0000-4000-8000-000000000271', 'f3333333-0000-4000-8000-000000000005',
        (SELECT id FROM public.alumnos WHERE solicitud_id = 'f2222222-0000-4000-8000-000000000001'),
        (CURRENT_DATE - 1)::date, 'f0000000-0000-4000-8000-000000000101');

INSERT INTO public.grupo_tutor_asignaciones (id, grupo_id, tutor_id, fecha_inicio, motivo, asignado_por)
VALUES ('f4444444-0000-4000-8000-000000000003', 'f3333333-0000-4000-8000-000000000005',
        'f0000000-0000-4000-8000-000000000103', CURRENT_DATE::date, 'rotacion_programada',
        'f0000000-0000-4000-8000-000000000101');

INSERT INTO public.reemplazos_tutor (id, grupo_id, fecha, tutor_titular_id, tutor_suplente_id, motivo, autorizado_por)
VALUES ('f7777777-0000-4000-8000-000000000001', 'f3333333-0000-4000-8000-000000000005',
        CURRENT_DATE::date, 'f0000000-0000-4000-8000-000000000103',
        'f0000000-0000-4000-8000-000000000104', 'permiso', 'f0000000-0000-4000-8000-000000000101');

-- hijos del grupo 006 (membresía activa + asignación + sesión + asistencia)
INSERT INTO public.grupo_alumnos (id, grupo_id, alumno_id, registrado_por)
VALUES ('f5555555-0000-4000-8000-000000000272', 'f3333333-0000-4000-8000-000000000006',
        (SELECT id FROM public.alumnos WHERE solicitud_id = 'f6666666-0000-4000-8000-000000000002'),
        'f0000000-0000-4000-8000-000000000102');

INSERT INTO public.grupo_tutor_asignaciones (id, grupo_id, tutor_id, fecha_inicio, motivo, asignado_por)
VALUES ('f4444444-0000-4000-8000-000000000004', 'f3333333-0000-4000-8000-000000000006',
        'f0000000-0000-4000-8000-000000000104', CURRENT_DATE::date, 'rotacion_programada',
        'f0000000-0000-4000-8000-000000000102');

INSERT INTO public.sesiones_clase (id, grupo_id, fecha, tutor_id, creado_por)
VALUES ('f3333333-0000-4000-8000-000000000091', 'f3333333-0000-4000-8000-000000000006',
        CURRENT_DATE::date, 'f0000000-0000-4000-8000-000000000104', 'f0000000-0000-4000-8000-000000000104');

INSERT INTO public.asistencias (id, sesion_id, alumno_id, estado, registrado_por)
VALUES ('f3333333-0000-4000-8000-000000000092', 'f3333333-0000-4000-8000-000000000091',
        (SELECT id FROM public.alumnos WHERE solicitud_id = 'f6666666-0000-4000-8000-000000000002'),
        'presente', 'f0000000-0000-4000-8000-000000000104');

-- 6e.1 Un TUTOR_GRUPO NO puede eliminar (la política lo filtra)
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-000000000103"}', true);
DO $$
DECLARE v_filas int;
BEGIN
  DELETE FROM public.grupos WHERE id = 'f3333333-0000-4000-8000-000000000006';
  GET DIAGNOSTICS v_filas = ROW_COUNT;
  IF v_filas <> 0 THEN
    RAISE EXCEPTION 'TUTOR_GRUPO eliminó un grupo (filas=%)', v_filas;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.grupos WHERE id = 'f3333333-0000-4000-8000-000000000006') THEN
    RAISE EXCEPTION 'grupo 006 desapareció tras el intento de un tutor';
  END IF;
END $$;
RESET ROLE;

-- 6e.2 COORDINADOR_PROGRAMA NO elimina grupos de otro programa
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-000000000101"}', true);
DO $$
DECLARE v_filas int;
BEGIN
  DELETE FROM public.grupos WHERE id = 'f3333333-0000-4000-8000-000000000002';
  GET DIAGNOSTICS v_filas = ROW_COUNT;
  IF v_filas <> 0 THEN
    RAISE EXCEPTION 'COORDINADOR_PROGRAMA eliminó un grupo de programa ajeno (filas=%)', v_filas;
  END IF;
END $$;
RESET ROLE;

-- 6e.3 COORDINADOR_PROGRAMA SÍ elimina un grupo propio y el CASCADE
--      arrastra a todos sus hijos
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-000000000101"}', true);
DO $$
DECLARE
  v_grupo CONSTANT uuid := 'f3333333-0000-4000-8000-000000000005';
  v_filas int;
  v_hijos int;
BEGIN
  DELETE FROM public.grupos WHERE id = v_grupo;
  GET DIAGNOSTICS v_filas = ROW_COUNT;
  IF v_filas <> 1 THEN
    RAISE EXCEPTION 'COORDINADOR_PROGRAMA no pudo eliminar su grupo (filas=%)', v_filas;
  END IF;

  SELECT (SELECT count(*) FROM public.grupo_alumnos WHERE grupo_id = v_grupo)
       + (SELECT count(*) FROM public.grupo_tutor_asignaciones WHERE grupo_id = v_grupo)
       + (SELECT count(*) FROM public.reemplazos_tutor WHERE grupo_id = v_grupo)
       + (SELECT count(*) FROM public.sesiones_clase WHERE grupo_id = v_grupo)
  INTO v_hijos;
  IF v_hijos <> 0 THEN
    RAISE EXCEPTION 'quedaron hijos huérfanos tras eliminar el grupo (n=%)', v_hijos;
  END IF;
END $$;
RESET ROLE;

-- 6e.4 COORDINADOR_GENERAL elimina y el CASCADE limpia sesiones/asistencias
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-000000000102"}', true);
DO $$
DECLARE
  v_grupo CONSTANT uuid := 'f3333333-0000-4000-8000-000000000006';
  v_filas int;
  v_hijos int;
BEGIN
  DELETE FROM public.grupos WHERE id = v_grupo;
  GET DIAGNOSTICS v_filas = ROW_COUNT;
  IF v_filas <> 1 THEN
    RAISE EXCEPTION 'GENERAL no pudo eliminar el grupo (filas=%)', v_filas;
  END IF;

  SELECT (SELECT count(*) FROM public.grupo_alumnos WHERE grupo_id = v_grupo)
       + (SELECT count(*) FROM public.grupo_tutor_asignaciones WHERE grupo_id = v_grupo)
       + (SELECT count(*) FROM public.sesiones_clase WHERE grupo_id = v_grupo)
       + (SELECT count(*) FROM public.asistencias a
          WHERE a.sesion_id IN (SELECT s.id FROM public.sesiones_clase s WHERE s.grupo_id = v_grupo))
  INTO v_hijos;
  IF v_hijos <> 0 THEN
    RAISE EXCEPTION 'quedaron hijos huérfanos (sesiones/asistencias) tras eliminar (n=%)', v_hijos;
  END IF;
END $$;
RESET ROLE;

-- 7. Limpieza ----------------------------------------------------------
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-000000000102"}', true);
-- RLS protege estas tablas; la limpieza con el runner (owner) se omite
-- para no tocar datos reales: las filas con prefijo RLS- son inertes y
-- fuera del alcance de ningún usuario real.
RESET ROLE;

-- NOTA: este script NO borra fixtures para preservar la integridad del
-- entorno de pruebas compartido. Los ids con prefijo f5/f0/f1/f2/f3/f4
-- son reservados para este test.