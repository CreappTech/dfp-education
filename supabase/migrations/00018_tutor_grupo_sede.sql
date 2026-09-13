-- ============================================================
-- Fix: TUTOR_GRUPO puede asignarse a una sede sin programa.
-- Motivo: el formulario de creación de usuarios exige una sede
-- para el rol Tutor de Grupo (programa opcional). La constraint
-- solo permitía programa asignado o sede+programa vacíos, por lo
-- que TUTOR_GRUPO + sede (sin programa) violaba el check.
-- Se mantiene la rama sede+programa vacíos para compatibilidad
-- con membresías legacy migradas de perfiles.role.
-- ============================================================

ALTER TABLE public.memberships DROP CONSTRAINT memberships_scope_check;

ALTER TABLE public.memberships ADD CONSTRAINT memberships_scope_check CHECK (
  (role IN ('COORDINADOR_GENERAL', 'OFICIAL_DATOS')
    AND sede_id IS NULL AND programa_id IS NULL AND country_id IS NULL)
  OR (role = 'COORDINADOR_PAIS'
    AND country_id IS NOT NULL AND sede_id IS NULL AND programa_id IS NULL)
  OR (role = 'COORDINADOR_SEDE'
    AND sede_id IS NOT NULL AND programa_id IS NULL AND country_id IS NULL)
  OR (role IN ('COORDINADOR_PROGRAMA', 'PSICOSOCIAL')
    AND programa_id IS NOT NULL AND country_id IS NULL)
  OR (role = 'TUTOR_GRUPO' AND country_id IS NULL
    AND (sede_id IS NOT NULL OR programa_id IS NOT NULL
         OR (sede_id IS NULL AND programa_id IS NULL)))
);