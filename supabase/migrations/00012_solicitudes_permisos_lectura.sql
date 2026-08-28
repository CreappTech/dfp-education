-- ============================================================
-- 00012: permisos de solo lectura + check de estado
-- Las escrituras a solicitudes/consentimientos existen SOLO vía
-- RPCs SECURITY DEFINER. authenticated no necesita más que SELECT.
-- ============================================================

REVOKE ALL ON public.solicitudes FROM authenticated;
REVOKE ALL ON public.consentimientos FROM authenticated;
GRANT SELECT ON public.solicitudes TO authenticated;
GRANT SELECT ON public.consentimientos TO authenticated;

-- Check de máquina de estados que faltaba (las transiciones se validan en
-- cambiar_estado_solicitud, pero se refuerza a nivel de tabla).
ALTER TABLE public.solicitudes
  ADD CONSTRAINT solicitudes_estado_check
  CHECK (estado IN ('pendiente', 'confirmado', 'rechazado'));