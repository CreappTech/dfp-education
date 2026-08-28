-- ============================================================
-- 00010: Formulario 1 (Intake) — solicitudes + consentimientos
-- Máquina: pendiente → confirmado/rechazado (motivo obligatorio)
-- Escritura SOLO vía RPCs SECURITY DEFINER; lectura por RLS.
-- ============================================================

CREATE TABLE public.solicitudes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  estado text NOT NULL DEFAULT 'pendiente',
  motivo_rechazo text,
  via text NOT NULL CHECK (via IN ('interna', 'publica')),
  sede_id uuid NOT NULL REFERENCES public.sedes (id),
  programa_id uuid NOT NULL REFERENCES public.programas (id),
  created_by uuid REFERENCES public.perfiles (id),
  nombres text NOT NULL,
  apellidos text NOT NULL,
  fecha_nacimiento date NOT NULL,
  menor_edad boolean NOT NULL,
  tipo_documento text NOT NULL CHECK (tipo_documento IN ('CC', 'TI', 'CE', 'PA', 'RC', 'OTRO')),
  numero_documento text NOT NULL,
  telefono text,
  correo text,
  direccion text,
  pais_id uuid REFERENCES public.countries (id),
  departamento_id uuid REFERENCES public.departamentos (id),
  municipio_id uuid REFERENCES public.municipios (id),
  barrio_id uuid REFERENCES public.barrios (id),
  sexo text CHECK (sexo IN ('M', 'F', 'O')),
  estrato smallint CHECK (estrato BETWEEN 1 AND 6),
  colegio text,
  grado text,
  canal_captacion text,
  asiste_dfp boolean,
  asiste_otra_iglesia boolean,
  otra_iglesia_nombre text,
  acudiente_nombre text,
  acudiente_parentesco text,
  acudiente_tipo_documento text CHECK (acudiente_tipo_documento IN ('CC', 'TI', 'CE', 'PA', 'RC', 'OTRO')),
  acudiente_numero_documento text,
  acudiente_telefono text,
  acudiente_correo text,
  acudiente_tiene_documento_custodia boolean,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT solicitudes_edad_fecha_check
    CHECK (fecha_nacimiento >= '1900-01-01'::date AND fecha_nacimiento <= CURRENT_DATE),
  CONSTRAINT solicitudes_rechazo_motivo_check
    CHECK (estado <> 'rechazado' OR motivo_rechazo IS NOT NULL)
);

CREATE TABLE public.consentimientos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  solicitud_id uuid NOT NULL REFERENCES public.solicitudes (id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('general', 'habeas_data')),
  otorgado boolean NOT NULL,
  version_texto text NOT NULL DEFAULT 'v1',
  ip text,
  otorgado_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_consentimiento_por_solicitud UNIQUE (solicitud_id, tipo)
);

CREATE INDEX idx_solicitudes_estado ON public.solicitudes USING btree (estado);
CREATE INDEX idx_solicitudes_sede_estado ON public.solicitudes USING btree (sede_id, estado);
CREATE INDEX idx_solicitudes_programa ON public.solicitudes USING btree (programa_id);
CREATE INDEX idx_consentimientos_solicitud ON public.consentimientos USING btree (solicitud_id);

CREATE TRIGGER trg_solicitudes_updated
  BEFORE UPDATE ON public.solicitudes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- RLS -----------------------------------------------------------------
ALTER TABLE public.solicitudes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consentimientos ENABLE ROW LEVEL SECURITY;

-- Coordinadores ven las solicitudes de las sedes de su alcance (misma
-- lógica de usuario_sedes_ids usada por la bandeja).
CREATE POLICY solicitudes_select_coord ON public.solicitudes
  FOR SELECT TO authenticated
  USING (
    user_role() = ANY (ARRAY[
      'COORDINADOR_GENERAL', 'COORDINADOR_PAIS',
      'COORDINADOR_SEDE', 'COORDINADOR_PROGRAMA'
    ]::user_role[])
    AND sede_id = ANY (usuario_sedes_ids())
  );

-- Quien registró la solicitud siempre la ve (vía interna).
CREATE POLICY solicitudes_select_own ON public.solicitudes
  FOR SELECT TO authenticated
  USING (created_by = auth.uid());

CREATE POLICY consentimientos_select_coord ON public.consentimientos
  FOR SELECT TO authenticated
  USING (
    user_role() = ANY (ARRAY[
      'COORDINADOR_GENERAL', 'COORDINADOR_PAIS',
      'COORDINADOR_SEDE', 'COORDINADOR_PROGRAMA'
    ]::user_role[])
    AND EXISTS (
      SELECT 1 FROM public.solicitudes s
      WHERE s.id = consentimientos.solicitud_id
        AND s.sede_id = ANY (usuario_sedes_ids())
    )
  );

CREATE POLICY consentimientos_select_own ON public.consentimientos
  FOR SELECT TO authenticated
  USING (
    solicitud_id IN (
      SELECT s.id FROM public.solicitudes s WHERE s.created_by = auth.uid()
    )
  );

-- Acceso directo solo de lectura: la escritura va por los RPCs definer.
REVOKE ALL ON public.solicitudes FROM anon, public;
REVOKE ALL ON public.consentimientos FROM anon, public;
GRANT SELECT ON public.solicitudes, public.consentimientos TO authenticated;

-- RPCs -----------------------------------------------------------------
-- Sedes alcanzables por el contexto activo del usuario (bandeja / alcance).
CREATE OR REPLACE FUNCTION public.usuario_sedes_ids()
RETURNS uuid[]
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_role public.user_role := public.user_role();
  v_sede uuid := public.ctx_sede_id();
  v_pais uuid := public.ctx_country_id();
BEGIN
  -- COORDINADOR_GENERAL / COORDINADOR_PROGRAMA sin sede de contexto: todas
  IF v_role IN ('COORDINADOR_GENERAL', 'COORDINADOR_PROGRAMA') AND v_sede IS NULL THEN
    RETURN ARRAY(SELECT s.id FROM public.sedes s WHERE s.is_active ORDER BY s.id);
  END IF;
  -- Contexto de sede seleccionado
  IF v_sede IS NOT NULL THEN
    RETURN ARRAY[v_sede];
  END IF;
  -- Contexto de país seleccionado → sedes de ese país
  IF v_pais IS NOT NULL THEN
    RETURN ARRAY(
      SELECT s.id
      FROM public.sedes s
      JOIN public.municipios m ON m.id = s.municipio_id
      JOIN public.departamentos d ON d.id = m.departamento_id
      WHERE d.country_id = v_pais AND s.is_active
      ORDER BY s.id
    );
  END IF;
  RETURN ARRAY[]::uuid[];
END;
$$;

-- Registro de solicitud: la vía (interna/publica) se determina por el rol
-- JWT, nunca por el payload. Crea la solicitud + consentimientos v1.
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
    pais_id, departamento_id, municipio_id, barrio_id,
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
    NULLIF(p_data->>'municipio_id', '')::uuid, NULLIF(p_data->>'barrio_id', '')::uuid,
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

-- Transiciones de estado (confirmado / rechazado con motivo), solo para
-- coordinadores y dentro de su alcance territorial.
CREATE OR REPLACE FUNCTION public.cambiar_estado_solicitud(
  p_solicitud_id uuid,
  p_nuevo_estado text,
  p_motivo text DEFAULT NULL,
  p_ip inet DEFAULT NULL,
  p_user_agent text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role public.user_role := public.user_role();
  v_estado text;
  v_sede uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF v_role NOT IN ('COORDINADOR_GENERAL', 'COORDINADOR_PAIS', 'COORDINADOR_SEDE', 'COORDINADOR_PROGRAMA') THEN
    RAISE EXCEPTION 'forbidden: solo coordinadores gestionan solicitudes';
  END IF;
  IF p_nuevo_estado NOT IN ('confirmado', 'rechazado') THEN
    RAISE EXCEPTION 'estado no permitido';
  END IF;

  SELECT estado, sede_id INTO v_estado, v_sede
  FROM public.solicitudes WHERE id = p_solicitud_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'solicitud no encontrada'; END IF;
  IF NOT (v_sede = ANY(public.usuario_sedes_ids())) THEN
    RAISE EXCEPTION 'forbidden: solicitud fuera del alcance del coordinador';
  END IF;

  IF p_nuevo_estado = 'confirmado' THEN
    IF v_estado <> 'pendiente' THEN
      RAISE EXCEPTION 'solo se puede confirmar una solicitud pendiente';
    END IF;
    UPDATE public.solicitudes
    SET estado = 'confirmado', motivo_rechazo = NULL, updated_at = now()
    WHERE id = p_solicitud_id;
    PERFORM public.log_audit('SOLICITUD_CONFIRMADA', 'solicitudes', p_solicitud_id, p_ip, p_user_agent);
  ELSE
    IF p_motivo IS NULL OR btrim(p_motivo) = '' THEN
      RAISE EXCEPTION 'motivo obligatorio para rechazar';
    END IF;
    UPDATE public.solicitudes
    SET estado = 'rechazado', motivo_rechazo = btrim(p_motivo), updated_at = now()
    WHERE id = p_solicitud_id;
    PERFORM public.log_audit('SOLICITUD_RECHAZADA', 'solicitudes', p_solicitud_id, p_ip, p_user_agent);
  END IF;
END;
$$;

-- Catálogo público para la landing de registro (vía pública anónima).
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
    'barrios', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', id, 'municipio_id', municipio_id, 'name', name) ORDER BY name)
      FROM public.barrios WHERE is_active), '[]'::jsonb),
    'sedes', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', id, 'name', name) ORDER BY name)
      FROM public.sedes WHERE is_active), '[]'::jsonb),
    'programas', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', id, 'name', name) ORDER BY name)
      FROM public.programas WHERE is_active), '[]'::jsonb)
  );
$$;

-- Ejecución de funciones: público solo para los RPC públicos
REVOKE EXECUTE ON FUNCTION public.registrar_solicitud(jsonb, inet, text) FROM public;
REVOKE EXECUTE ON FUNCTION public.cambiar_estado_solicitud(uuid, text, text, inet, text) FROM public;
REVOKE EXECUTE ON FUNCTION public.usuario_sedes_ids() FROM public;
GRANT EXECUTE ON FUNCTION public.registrar_solicitud(jsonb, inet, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cambiar_estado_solicitud(uuid, text, text, inet, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.usuario_sedes_ids() TO authenticated;
GRANT EXECUTE ON FUNCTION public.catalogo_publico() TO anon, authenticated;