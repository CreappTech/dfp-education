-- ============================================================================
-- Dashboard de Supervisión (F12 extendido) — Vistas de solo lectura
-- ============================================================================
-- Estas vistas NO usan SECURITY DEFINER a propósito: heredan la Row Level
-- Security de las tablas base (solicitudes, sedes, programas, perfiles,
-- memberships, consentimientos). De este modo, un coordinador solo agrega los
-- datos que su rol y su alcance territorial (usuario_sedes_ids()) le permiten
-- ver, tal como exige el patrón RLS-first de Architecture.md.
--
-- Principios:
--   * Solo lectura (SELECT): ningún acceso directo a mutación.
--   * Excluyen PII nominal innecesaria (ADR-08 / RN-10): no se exponen nombres,
--     documentos, teléfonos ni valores de consentimientos sensibles, solo
--     agregados / porcentajes / conteos.
--   * OFICIAL_DATOS no tiene RLS de lectura sobre `solicitudes`; por tanto estas
--     vistas devuelven vacío para ese rol (coherente con la política actual).
--     Ver "PENDIENTES" al final del archivo.
--
-- Rendimiento: los conteos agregados pesados son candidatos a vista
-- materializada refrescada por pg_cron si el volumen crece.
-- TODO: materializar si >100k solicitudes.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Población por programa (estudiantes confirmados)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_dashboard_poblacion_programa
WITH (security_invoker = true) AS
SELECT
  p.id AS programa_id,
  p.name AS programa,
  count(*) AS estudiantes
FROM public.solicitudes s
JOIN public.programas p ON p.id = s.programa_id
WHERE s.estado = 'confirmado'
GROUP BY p.id, p.name
ORDER BY estudiantes DESC;

-- ---------------------------------------------------------------------------
-- 2. Población por sede (estudiantes confirmados)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_dashboard_poblacion_sede
WITH (security_invoker = true) AS
SELECT
  sd.id AS sede_id,
  sd.name AS sede,
  count(*) AS estudiantes
FROM public.solicitudes s
JOIN public.sedes sd ON sd.id = s.sede_id
WHERE s.estado = 'confirmado'
GROUP BY sd.id, sd.name
ORDER BY estudiantes DESC;

-- ---------------------------------------------------------------------------
-- 3. Población geográfica: país → departamento → municipio (estudiantes
--    confirmados). Sin PII nominal.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_dashboard_poblacion_geografia
WITH (security_invoker = true) AS
SELECT
  c.id AS pais_id,
  c.name AS pais,
  d.id AS departamento_id,
  d.name AS departamento,
  m.id AS municipio_id,
  m.name AS municipio,
  count(DISTINCT s.id) AS estudiantes
FROM public.solicitudes s
LEFT JOIN public.countries c ON c.id = s.pais_id
LEFT JOIN public.departamentos d ON d.id = s.departamento_id
LEFT JOIN public.municipios m ON m.id = s.municipio_id
WHERE s.estado = 'confirmado'
GROUP BY c.id, c.name, d.id, d.name, m.id, m.name;

-- ---------------------------------------------------------------------------
-- 4. Caracterización: pirámide poblacional edad × sexo (estudiantes
--    confirmados). Agrupa en buckets de edad. Solo conteos, no datos nominales.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_dashboard_caracterizacion_edad_sexo
WITH (security_invoker = true) AS
SELECT
  CASE
    WHEN EXTRACT(YEAR FROM age(s.fecha_nacimiento)) < 5 THEN '0-4'
    WHEN EXTRACT(YEAR FROM age(s.fecha_nacimiento)) < 10 THEN '5-9'
    WHEN EXTRACT(YEAR FROM age(s.fecha_nacimiento)) < 14 THEN '10-13'
    WHEN EXTRACT(YEAR FROM age(s.fecha_nacimiento)) < 18 THEN '14-17'
    WHEN EXTRACT(YEAR FROM age(s.fecha_nacimiento)) < 26 THEN '18-25'
    WHEN EXTRACT(YEAR FROM age(s.fecha_nacimiento)) < 36 THEN '26-35'
    WHEN EXTRACT(YEAR FROM age(s.fecha_nacimiento)) < 51 THEN '36-50'
    ELSE '51+'
  END AS bucket_edad,
  s.sexo AS sexo,
  count(*) AS total
FROM public.solicitudes s
WHERE s.estado = 'confirmado' AND s.sexo IN ('M', 'F') AND s.fecha_nacimiento IS NOT NULL
GROUP BY bucket_edad, s.sexo
ORDER BY bucket_edad;

-- ---------------------------------------------------------------------------
-- 5. Caracterización: distribución por estrato (estudiantes confirmados)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_dashboard_caracterizacion_estrato
WITH (security_invoker = true) AS
SELECT
  s.estrato AS estrato,
  count(*) AS total
FROM public.solicitudes s
WHERE s.estado = 'confirmado' AND s.estrato IS NOT NULL
GROUP BY s.estrato
ORDER BY s.estrato;

-- ---------------------------------------------------------------------------
-- 6. Caracterización: distribución por colegio / grado (top 10 en la app)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_dashboard_caracterizacion_colegio_grado
WITH (security_invoker = true) AS
SELECT
  s.colegio AS colegio,
  s.grado AS grado,
  count(*) AS total
FROM public.solicitudes s
WHERE s.estado = 'confirmado' AND s.colegio IS NOT NULL
GROUP BY s.colegio, s.grado
ORDER BY total DESC;

-- ---------------------------------------------------------------------------
-- 7. Equipo: conteo de perfiles activos por rol (todos, sin PII)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_dashboard_equipo_roles
WITH (security_invoker = true) AS
SELECT
  p.role AS rol,
  count(*) AS total
FROM public.perfiles p
WHERE p.is_active
GROUP BY p.role;

-- ---------------------------------------------------------------------------
-- 8. Equipo: sedes sin coordinador asignado (miembros coordinadores activos
--    acotados por sede). No expone PII.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_dashboard_sedes_sin_coordinador
WITH (security_invoker = true) AS
SELECT
  sd.id AS sede_id,
  sd.name AS sede
FROM public.sedes sd
WHERE sd.is_active
  AND NOT EXISTS (
    SELECT 1
    FROM public.memberships m
    WHERE m.sede_id = sd.id
      AND m.is_active
      AND m.role IN (
        'COORDINADOR_SEDE', 'COORDINADOR_PROGRAMA'
      )
  );

-- ---------------------------------------------------------------------------
-- 9. Cumplimiento: consentimientos otorgados — SOLO porcentajes agregados.
--    Jamás valores nominales ni desagregados por persona (RN-07 / ADR-08).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_dashboard_cumplimiento_consentimientos
WITH (security_invoker = true) AS
SELECT
  count(*) FILTER (WHERE c.otorgado) AS otorgados,
  count(*) AS total,
  CASE WHEN count(*) = 0 THEN 0 ELSE
    round(100.0 * count(*) FILTER (WHERE c.otorgado) / count(*), 1)
  END AS pct_otorgado
FROM public.consentimientos c
JOIN public.solicitudes s ON s.id = c.solicitud_id
WHERE s.estado = 'confirmado';

-- ---------------------------------------------------------------------------
-- 10. Cumplimiento: posibles duplicados (mismo tipo + número de documento),
--     pendientes de revisión. Agrega solo el conteo por clave, sin PII del
--     titular.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_dashboard_duplicados
WITH (security_invoker = true) AS
SELECT
  s.tipo_documento AS tipo_documento,
  s.numero_documento AS numero_documento,
  count(*) AS ocurrencias,
  count(*) FILTER (WHERE s.estado = 'pendiente') AS pendientes
FROM public.solicitudes s
WHERE s.numero_documento IS NOT NULL AND s.tipo_documento IS NOT NULL
GROUP BY s.tipo_documento, s.numero_documento
HAVING count(*) > 1
ORDER BY ocurrencias DESC;

-- ---------------------------------------------------------------------------
-- 11. Tendencia temporal: solicitudes por día (la app agrupa por semana/mes).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_dashboard_tendencia_temporal
WITH (security_invoker = true) AS
SELECT
  date_trunc('day', s.created_at)::date AS dia,
  count(*) AS solicitudes
FROM public.solicitudes s
GROUP BY date_trunc('day', s.created_at)::date
ORDER BY dia;

-- ============================================================================
-- Permisos: solo lectura para el rol autenticado (cada vista hereda RLS).
-- ============================================================================
GRANT SELECT ON
  public.v_dashboard_poblacion_programa,
  public.v_dashboard_poblacion_sede,
  public.v_dashboard_poblacion_geografia,
  public.v_dashboard_caracterizacion_edad_sexo,
  public.v_dashboard_caracterizacion_estrato,
  public.v_dashboard_caracterizacion_colegio_grado,
  public.v_dashboard_equipo_roles,
  public.v_dashboard_sedes_sin_coordinador,
  public.v_dashboard_cumplimiento_consentimientos,
  public.v_dashboard_duplicados,
  public.v_dashboard_tendencia_temporal
TO authenticated;

-- ============================================================================
-- PENDIENTES (documentación dentro de la propia migración):
--   * Tab "Conversión y SLA" y funnel: requieren el pipeline de estados
--     (nuevo → contactado → cita_agendada → documentacion_verificada →
--     matriculado) y timestamps de contacto/cita. Esas columnas y la máquina
--     de estados pertenecen a F09 (bandeja con acciones), F16 y F17 (jobs SLA
--     24h/48h/72h), aún NO implementadas. Cuando existan, agregar:
--        v_dashboard_funnel_estados
--        v_dashboard_sla_cumplimiento
--        v_dashboard_motivos_rechazo
--   * "Alumnos por tutor": no existe relación tutor ↔ alumno en el esquema.
--     Requiere modelar esa asignación antes de construir v_dashboard_equipo_carga.
--   * OFICIAL_DATOS: no tiene RLS de lectura sobre `solicitudes`, por lo que
--     estas vistas le devuelven vacío. Si el negocio exige que ese rol vea el
--     dashboard global, debe ampliarse la política de RLS correspondiente.
-- ============================================================================
