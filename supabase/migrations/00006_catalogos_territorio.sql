-- ============================================================
-- Catálogos territoriales (País → Departamento → Municipio → Barrio)
-- - departamentos: nuevo nivel intermedio bajo countries
-- - cities → municipios: pasa de country_id a departamento_id
-- - barrios: nuevo nivel hoja bajo municipios
-- - sedes: city_id → municipio_id + barrio_id opcional
-- - Escritura de catálogos: solo COORDINADOR_GENERAL (RLS)
-- ============================================================

-- 1. departamentos ---------------------------------------------------
CREATE TABLE IF NOT EXISTS public.departamentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country_id UUID NOT NULL REFERENCES public.countries(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (country_id, name)
);

CREATE INDEX IF NOT EXISTS idx_departamentos_country ON public.departamentos(country_id);
ALTER TABLE public.departamentos ENABLE ROW LEVEL SECURITY;

-- 2. cities → municipios ----------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='cities') THEN
    ALTER TABLE public.cities RENAME TO municipios;
  END IF;
END $$;

-- política legada que sobrevive al rename (ya no aplica)
DROP POLICY IF EXISTS "cities_select" ON public.municipios;

-- el orden de columnas de country_id ya no aplica: se reemplaza tras el backfill
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='municipios' AND column_name='departamento_id') THEN
    ALTER TABLE public.municipios ADD COLUMN departamento_id UUID;
  END IF;
END $$;

-- 3. barrios ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.barrios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  municipio_id UUID NOT NULL REFERENCES public.municipios(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (municipio_id, name)
);

CREATE INDEX IF NOT EXISTS idx_barrios_municipio ON public.barrios(municipio_id);
ALTER TABLE public.barrios ENABLE ROW LEVEL SECURITY;

-- 4. Seed: departamentos necesarios (CO completo + MX/ES de las ciudades existentes)
INSERT INTO public.departamentos (country_id, name, code)
SELECT c.id, d.name, d.code
FROM (VALUES
  ('CO', 'Amazonas', '91'), ('CO', 'Antioquia', '05'), ('CO', 'Arauca', '81'),
  ('CO', 'Atlántico', '08'), ('CO', 'Bolívar', '13'), ('CO', 'Boyacá', '15'),
  ('CO', 'Caldas', '17'), ('CO', 'Caquetá', '18'), ('CO', 'Casanare', '85'),
  ('CO', 'Cauca', '19'), ('CO', 'Cesar', '20'), ('CO', 'Chocó', '27'),
  ('CO', 'Córdoba', '23'), ('CO', 'Cundinamarca', '25'), ('CO', 'Guainía', '94'),
  ('CO', 'Guaviare', '95'), ('CO', 'Huila', '41'), ('CO', 'La Guajira', '44'),
  ('CO', 'Magdalena', '47'), ('CO', 'Meta', '50'), ('CO', 'Nariño', '52'),
  ('CO', 'Norte de Santander', '54'), ('CO', 'Putumayo', '86'), ('CO', 'Quindío', '63'),
  ('CO', 'Risaralda', '66'), ('CO', 'San Andrés y Providencia', '88'),
  ('CO', 'Santander', '68'), ('CO', 'Sucre', '70'), ('CO', 'Tolima', '73'),
  ('CO', 'Valle del Cauca', '76'), ('CO', 'Vaupés', '97'), ('CO', 'Vichada', '99'),
  ('CO', 'Bogotá D.C.', '11'),
  ('MX', 'Ciudad de México', 'MX-09'), ('MX', 'Jalisco', 'MX-14'),
  ('ES', 'Madrid', 'ES-MD'), ('ES', 'Cataluña', 'ES-CT')
) AS d(c_code, name, code)
JOIN public.countries c ON c.code = d.c_code
WHERE NOT EXISTS (
  SELECT 1 FROM public.departamentos x WHERE x.country_id = c.id AND x.name = d.name
);

-- 5. Backfill municipios existentes a su departamento
UPDATE public.municipios m
SET departamento_id = d.id
FROM public.departamentos d
JOIN public.countries c ON c.id = d.country_id
WHERE m.country_id = c.id
  AND ( (c.code = 'CO' AND m.name = 'Bogotá'     AND d.name = 'Bogotá D.C.')
     OR (c.code = 'CO' AND m.name = 'Medellín'   AND d.name = 'Antioquia')
     OR (c.code = 'CO' AND m.name = 'Cali'       AND d.name = 'Valle del Cauca')
     OR (c.code = 'CO' AND m.name = 'Barranquilla' AND d.name = 'Atlántico')
     OR (c.code = 'MX' AND m.name = 'Ciudad de México' AND d.name = 'Ciudad de México')
     OR (c.code = 'MX' AND m.name = 'Guadalajara' AND d.name = 'Jalisco')
     OR (c.code = 'ES' AND m.name = 'Madrid'     AND d.name = 'Madrid')
     OR (c.code = 'ES' AND m.name = 'Barcelona'  AND d.name = 'Cataluña')
  );

-- 6. Endurecer municipios: dropear country_id y not null departamento_id
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='municipios' AND column_name='country_id') THEN
    ALTER TABLE public.municipios DROP COLUMN country_id;
  END IF;
END $$;

ALTER TABLE public.municipios ALTER COLUMN departamento_id SET NOT NULL;

ALTER TABLE public.municipios ADD CONSTRAINT municipios_departamento_fkey
  FOREIGN KEY (departamento_id) REFERENCES public.departamentos(id) ON DELETE RESTRICT;

-- renombrar índice legado
DROP INDEX IF EXISTS public.idx_cities_country;

-- 7. sedes → municipio + barrio opcional ---------------------------------
ALTER TABLE public.sedes RENAME COLUMN city_id TO municipio_id;
ALTER TABLE public.sedes ADD COLUMN IF NOT EXISTS barrio_id UUID REFERENCES public.barrios(id) ON DELETE SET NULL;
DROP INDEX IF EXISTS public.idx_sedes_city;
CREATE INDEX IF NOT EXISTS idx_sedes_municipio ON public.sedes(municipio_id);
CREATE INDEX IF NOT EXISTS idx_sedes_barrio ON public.sedes(barrio_id);

-- 8. RLS: policies sobre los nuevos catálogos ---------------------------
-- escritura solo COORDINADOR_GENERAL (todas las tablas de catálogos maestros)

DROP POLICY IF EXISTS "departamentos_select" ON public.departamentos;
CREATE POLICY "departamentos_select" ON public.departamentos
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "departamentos_insert_admin" ON public.departamentos;
CREATE POLICY "departamentos_insert_admin" ON public.departamentos
  FOR INSERT TO authenticated WITH CHECK (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "departamentos_update_admin" ON public.departamentos;
CREATE POLICY "departamentos_update_admin" ON public.departamentos
  FOR UPDATE TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "departamentos_delete_admin" ON public.departamentos;
CREATE POLICY "departamentos_delete_admin" ON public.departamentos
  FOR DELETE TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "municipios_select" ON public.municipios;
CREATE POLICY "municipios_select" ON public.municipios
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "municipios_insert_admin" ON public.municipios;
CREATE POLICY "municipios_insert_admin" ON public.municipios
  FOR INSERT TO authenticated WITH CHECK (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "municipios_update_admin" ON public.municipios;
CREATE POLICY "municipios_update_admin" ON public.municipios
  FOR UPDATE TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "municipios_delete_admin" ON public.municipios;
CREATE POLICY "municipios_delete_admin" ON public.municipios
  FOR DELETE TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "barrios_select" ON public.barrios;
CREATE POLICY "barrios_select" ON public.barrios
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "barrios_insert_admin" ON public.barrios;
CREATE POLICY "barrios_insert_admin" ON public.barrios
  FOR INSERT TO authenticated WITH CHECK (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "barrios_update_admin" ON public.barrios;
CREATE POLICY "barrios_update_admin" ON public.barrios
  FOR UPDATE TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "barrios_delete_admin" ON public.barrios;
CREATE POLICY "barrios_delete_admin" ON public.barrios
  FOR DELETE TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

-- sedes: agregar policy admin para ver también sedes inactivas
DROP POLICY IF EXISTS "sedes_select_admin" ON public.sedes;
CREATE POLICY "sedes_select_admin" ON public.sedes
  FOR SELECT TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "sedes_insert_admin" ON public.sedes;
CREATE POLICY "sedes_insert_admin" ON public.sedes
  FOR INSERT TO authenticated WITH CHECK (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "sedes_update_admin" ON public.sedes;
CREATE POLICY "sedes_update_admin" ON public.sedes
  FOR UPDATE TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "sedes_delete_admin" ON public.sedes;
CREATE POLICY "sedes_delete_admin" ON public.sedes
  FOR DELETE TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

-- programas: policy admin para ver también inactivos
DROP POLICY IF EXISTS "programas_select_admin" ON public.programas;
CREATE POLICY "programas_select_admin" ON public.programas
  FOR SELECT TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "programas_insert_admin" ON public.programas;
CREATE POLICY "programas_insert_admin" ON public.programas
  FOR INSERT TO authenticated WITH CHECK (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "programas_update_admin" ON public.programas;
CREATE POLICY "programas_update_admin" ON public.programas
  FOR UPDATE TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

DROP POLICY IF EXISTS "programas_delete_admin" ON public.programas;
CREATE POLICY "programas_delete_admin" ON public.programas
  FOR DELETE TO authenticated USING (public.user_role() = 'COORDINADOR_GENERAL');

-- 9. Grants ----------------------------------------------------------------
REVOKE ALL ON TABLE public.departamentos, public.municipios, public.barrios FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.departamentos, public.municipios, public.barrios TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sedes, public.programas TO authenticated;