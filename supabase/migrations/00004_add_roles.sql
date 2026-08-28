-- ============================================================
-- Add Business.md roles to the user_role enum (Fase 1 / multi-role)
-- Aislada en su propia migración: ALTER TYPE ... ADD VALUE no puede
-- ejecutarse en la misma transacción que use el nuevo valor.
-- ============================================================

ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'COORDINADOR_PROGRAMA';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'OFICIAL_DATOS';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'PSICOSOCIAL';