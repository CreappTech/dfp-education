-- ============================================================================
-- Dashboard de Supervisión — Vistas adicionales (Fase 2)
-- ============================================================================
-- Estas vistas complementan las 11 vistas base de 00014_dashboard_views.sql.
-- Igual que las originales, usan security_invoker = true para heredar RLS.
-- NO usan SECURITY DEFINER.
--
-- PENDIENTES documentadas (no se implementan aquí):
--   * v_dashboard_sla_cumplimiento: requiere columnas de timestamp de contacto
--     (fecha_primer_contacto, estado_seguimiento) que aún no existen en la
--     tabla solicitudes. Disponible cuando se implemente F09-F11.
--   * v_dashboard_equipo_carga: requiere relación tutor ↔ alumno (campo
--     tutor_id o tabla pivote) que no existe en el esquema actual.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 12. Conversión: funnel de estados (pendiente → confirmado → rechazado)
--     Resume el pipeline real de 3 estados del sistema actual.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_dashboard_funnel_estados
WITH (security_invoker = true) AS
SELECT
  s.estado AS estado,
  count(*) AS total
FROM public.solicitudes s
GROUP BY s.estado
ORDER BY
  CASE s.estado
    WHEN 'pendiente' THEN 1
    WHEN 'confirmado' THEN 2
    WHEN 'rechazado' THEN 3
    ELSE 4
  END;

-- ---------------------------------------------------------------------------
-- 13. Conversión: motivos de rechazo (solo solicitudes rechazadas)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_dashboard_motivos_rechazo
WITH (security_invoker = true) AS
SELECT
  coalesce(s.motivo_rechazo, 'Sin motivo especificado') AS motivo,
  count(*) AS total
FROM public.solicitudes s
WHERE s.estado = 'rechazado'
GROUP BY s.motivo_rechazo
ORDER BY total DESC;

-- ---------------------------------------------------------------------------
-- 14. Cumplimiento: consentimientos otorgados por tipo.
--     Devuelve SOLO porcentajes agregados, nunca valores nominales por alumno.
--     Si el negocio agrega nuevos tipos de consentimiento, esta vista los
--     incluye automáticamente sin cambios de código.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_dashboard_cumplimiento_por_tipo
WITH (security_invoker = true) AS
SELECT
  c.tipo AS tipo,
  count(*) AS total,
  count(*) FILTER (WHERE c.otorgado) AS otorgados,
  CASE WHEN count(*) = 0 THEN 0 ELSE
    round(100.0 * count(*) FILTER (WHERE c.otorgado) / count(*), 1)
  END AS pct_otorgado
FROM public.consentimientos c
JOIN public.solicitudes s ON s.id = c.solicitud_id
WHERE s.estado = 'confirmado'
GROUP BY c.tipo
ORDER BY c.tipo;

-- ============================================================================
-- Permisos: solo lectura para el rol autenticado.
-- ============================================================================
GRANT SELECT ON
  public.v_dashboard_funnel_estados,
  public.v_dashboard_motivos_rechazo,
  public.v_dashboard_cumplimiento_por_tipo
TO authenticated;
