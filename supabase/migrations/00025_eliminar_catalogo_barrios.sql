-- ============================================================
-- 00025: eliminar el catálogo de barrios
--
-- El nivel territorial hoja (Barrio) deja de ser un catálogo
-- gestionado y pasa a ser texto libre:
--   - solicitudes.barrio_id  → solicitudes.barrio (text)
--   - sedes.barrio_id        → sedes.barrio (text)
-- Se hace backfill de los nombres existentes y se dropea la
-- tabla public.barrios junto con sus policies/index.
-- ============================================================

-- 1. solicitudes: texto libre + backfill + drop de la FK ----------------
ALTER TABLE public.solicitudes ADD COLUMN IF NOT EXISTS barrio text;

UPDATE public.solicitudes s
SET barrio = b.name
FROM public.barrios b
WHERE s.barrio_id IS NOT NULL
  AND s.barrio IS NULL
  AND s.barrio_id = b.id;

ALTER TABLE public.solicitudes DROP COLUMN IF EXISTS barrio_id;

-- 2. sedes: texto libre + backfill + drop de la FK ----------------------
ALTER TABLE public.sedes ADD COLUMN IF NOT EXISTS barrio text;

UPDATE public.sedes s
SET barrio = b.name
FROM public.barrios b
WHERE s.barrio_id IS NOT NULL
  AND s.barrio IS NULL
  AND s.barrio_id = b.id;

ALTER TABLE public.sedes DROP COLUMN IF EXISTS barrio_id;
DROP INDEX IF EXISTS public.idx_sedes_barrio;

-- 3. registrar_solicitud: lee barrio como texto --------------------------
CREATE OR REPLACE FUNCTION public.registrar_solicitud(
  p_data jsonb,
  p_ip inet DEFAULT NULL,
  p_user_agent text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_solicitud_id uuid;
  v_via text;
  v_uid uuid := auth.uid();
  v_role public.user_role;
  v_menor boolean;
  v_fecha date;
  v_sede_uuid uuid;
  v_programa_uuid uuid;
  v_parentesco text;
BEGIN
  -- Determinación de vía por rol (nunca confiable en el payload)
  IF auth.role() = 'authenticated' THEN
    v_role := public.user_role();
    IF v_role NOT IN ('COORDINADOR_GENERAL', 'COORDINADOR_PAIS', 'COORDINADOR_SEDE', 'COORDINADOR_PROGRAMA', 'TUTOR_GRUPO') THEN
      RAISE EXCEPTION 'forbidden: rol sin permiso para registrar solicitudes';
    END IF;
    v_via := 'interna';
  ELSIF auth.role() = 'anon' THEN
    v_via := 'publica';
  ELSE
    RAISE EXCEPTION 'forbidden: rol no permitido';
  END IF;

  -- Sede y programa válidos y activos
  v_sede_uuid := (p_data->>'sede_id')::uuid;
  v_programa_uuid := (p_data->>'programa_id')::uuid;
  IF NOT EXISTS (SELECT 1 FROM public.sedes WHERE id = v_sede_uuid AND is_active) THEN
    RAISE EXCEPTION 'sede no válida';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.programas WHERE id = v_programa_uuid AND is_active) THEN
    RAISE EXCEPTION 'programa no válido';
  END IF;

  -- Alcance de la vía interna: solo sedes del contexto activo
  IF v_via = 'interna' AND NOT (v_sede_uuid = ANY(public.usuario_sedes_ids())) THEN
    RAISE EXCEPTION 'forbidden: sede fuera del alcance del usuario';
  END IF;

  -- Campos obligatorios base
  IF NULLIF(btrim(p_data->>'nombres'), '') IS NULL OR NULLIF(btrim(p_data->>'apellidos'), '') IS NULL THEN
    RAISE EXCEPTION 'nombres y apellidos son obligatorios';
  END IF;
  IF NULLIF(btrim(p_data->>'numero_documento'), '') IS NULL THEN
    RAISE EXCEPTION 'número de documento es obligatorio';
  END IF;

  v_fecha := to_date(p_data->>'fecha_nacimiento', 'YYYY-MM-DD');
  v_menor := (age(CURRENT_DATE, v_fecha) < interval '18 years');

  -- Consentimientos: ambos tipos y otorgados en true
  IF NOT (p_data->'consentimientos' @> '[{"tipo":"general","otorgado":true},{"tipo":"habeas_data","otorgado":true}]') THEN
    RAISE EXCEPTION 'ambos consentimientos deben estar aceptados';
  END IF;

  -- Tutor/acudiente requerido para menores
  IF v_menor THEN
    IF NULLIF(btrim(p_data->>'acudiente_nombre'), '') IS NULL
       OR NULLIF(btrim(p_data->>'acudiente_parentesco'), '') IS NULL
       OR NULLIF(btrim(p_data->>'acudiente_numero_documento'), '') IS NULL THEN
      RAISE EXCEPTION 'datos del acudiente son obligatorios para menores';
    END IF;
    v_parentesco := lower(btrim(p_data->>'acudiente_parentesco'));
    IF v_parentesco NOT IN ('padre', 'madre') AND NOT COALESCE((p_data->>'acudiente_tiene_documento_custodia')::boolean, false) THEN
      RAISE EXCEPTION 'documento de custodia requerido si el responsable no es padre/madre';
    END IF;
  END IF;

  INSERT INTO public.solicitudes (
    estado, via, sede_id, programa_id, created_by,
    nombres, apellidos, fecha_nacimiento, menor_edad,
    tipo_documento, numero_documento, telefono, correo, direccion,
    pais_id, departamento_id, municipio_id, barrio,
    sexo, estrato, colegio, grado, canal_captacion,
    asiste_dfp, asiste_otra_iglesia, otra_iglesia_nombre,
    acudiente_nombre, acudiente_parentesco, acudiente_tipo_documento,
    acudiente_numero_documento, acudiente_telefono, acudiente_correo,
    acudiente_tiene_documento_custodia
  )
  VALUES (
    'pendiente', v_via, v_sede_uuid, v_programa_uuid,
    CASE WHEN v_via = 'interna' THEN v_uid ELSE NULL END,
    btrim(p_data->>'nombres'), btrim(p_data->>'apellidos'), v_fecha, v_menor,
    p_data->>'tipo_documento', btrim(p_data->>'numero_documento'),
    NULLIF(p_data->>'telefono', ''), NULLIF(p_data->>'correo', ''), NULLIF(p_data->>'direccion', ''),
    NULLIF(p_data->>'pais_id', '')::uuid, NULLIF(p_data->>'departamento_id', '')::uuid,
    NULLIF(p_data->>'municipio_id', '')::uuid, NULLIF(p_data->>'barrio', ''),
    NULLIF(p_data->>'sexo', ''), NULLIF(p_data->>'estrato', '')::smallint,
    NULLIF(p_data->>'colegio', ''), NULLIF(p_data->>'grado', ''), NULLIF(p_data->>'canal_captacion', ''),
    COALESCE((p_data->>'asiste_dfp')::boolean, false), COALESCE((p_data->>'asiste_otra_iglesia')::boolean, false),
    NULLIF(p_data->>'otra_iglesia_nombre', ''),
    NULLIF(btrim(p_data->>'acudiente_nombre'), ''), NULLIF(p_data->>'acudiente_parentesco', ''),
    NULLIF(p_data->>'acudiente_tipo_documento', ''), NULLIF(p_data->>'acudiente_numero_documento', ''),
    NULLIF(p_data->>'acudiente_telefono', ''), NULLIF(p_data->>'acudiente_correo', ''),
    CASE WHEN v_menor THEN COALESCE((p_data->>'acudiente_tiene_documento_custodia')::boolean, false) ELSE NULL END
  )
  RETURNING id INTO v_solicitud_id;

  -- Consentimientos versionados
  INSERT INTO public.consentimientos (solicitud_id, tipo, otorgado, version_texto, ip)
  SELECT v_solicitud_id, c->>'tipo', true, 'v1', p_ip::text
  FROM jsonb_array_elements(p_data->'consentimientos') c;

  PERFORM public.log_audit('SOLICITUD_REGISTRADA', 'solicitudes', v_solicitud_id, p_ip, p_user_agent);
  RETURN v_solicitud_id;
END;
$$;

-- 4. catálogo público: sin el nivel barrios -----------------------------
CREATE OR REPLACE FUNCTION public.catalogo_publico()
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT jsonb_build_object(
    'paises', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', id, 'name', name) ORDER BY name)
      FROM public.countries WHERE is_active), '[]'::jsonb),
    'departamentos', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', id, 'country_id', country_id, 'name', name) ORDER BY name)
      FROM public.departamentos WHERE is_active), '[]'::jsonb),
    'municipios', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', id, 'departamento_id', departamento_id, 'name', name) ORDER BY name)
      FROM public.municipios WHERE is_active), '[]'::jsonb),
    'sedes', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', id, 'name', name) ORDER BY name)
      FROM public.sedes WHERE is_active), '[]'::jsonb),
    'programas', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', id, 'name', name) ORDER BY name)
      FROM public.programas WHERE is_active), '[]'::jsonb)
  );
$$;

-- 5. drop de la tabla barrios -------------------------------------------
DROP POLICY IF EXISTS "barrios_select" ON public.barrios;
DROP POLICY IF EXISTS "barrios_insert_admin" ON public.barrios;
DROP POLICY IF EXISTS "barrios_update_admin" ON public.barrios;
DROP POLICY IF EXISTS "barrios_delete_admin" ON public.barrios;
DROP INDEX IF EXISTS public.idx_barrios_municipio;
DROP TABLE IF EXISTS public.barrios;