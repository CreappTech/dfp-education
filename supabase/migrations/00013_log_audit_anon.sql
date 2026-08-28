-- ============================================================
-- 00013: log_audit tolerante a actores anónimos
-- El registro público (/registro, rol anon sin sesión) llama a
-- log_audit desde registrar_solicitud; el viejo guard 'not authenticated'
-- rompía la vía pública. Como anon no tiene EXECUTE sobre log_audit,
-- solo lo invocan funciones SECURITY DEFINER, por lo que permitir
-- actor NULL mantiene la trazabilidad (ip/user_agent) sin inventar un
-- usuario.
-- ============================================================

CREATE OR REPLACE FUNCTION public.log_audit(
  p_action text,
  p_entity text,
  p_entity_id uuid DEFAULT NULL,
  p_ip inet DEFAULT NULL,
  p_user_agent text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_id uuid;
  v_uid uuid := auth.uid();
  v_role public.user_role := NULL;
BEGIN
  IF v_uid IS NOT NULL THEN
    v_role := public.user_role();
  END IF;

  INSERT INTO public.audit_log (actor_user_id, actor_role, action, entity, entity_id, ip_address, user_agent)
  VALUES (v_uid, v_role, p_action, p_entity, p_entity_id, p_ip, p_user_agent)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;