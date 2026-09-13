-- ============================================================
-- 00023 — Rol SUPER_ADMIN (paso 1/2): añadir al enum.
-- Aislada: ALTER TYPE ... ADD VALUE no puede usarse en la misma
-- transacción que el nuevo valor (precedente: 00004_add_roles).
-- ============================================================

ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'SUPER_ADMIN';