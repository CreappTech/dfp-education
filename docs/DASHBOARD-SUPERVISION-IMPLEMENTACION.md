# Dashboard de Supervisión (F12) — Estado de implementación

Documento de seguimiento para `specs/SPEC-Dashboard-Supervision.md`. Registra lo
implementado en la **Fase A**, las desviaciones acordadas y los pendientes.

## Alcance implementado (Fase A)

Ruta: `src/app/dashboard/supervision/` (sin route group; coincide con el enlace
del sidebar `Supervisión Global` / `Supervisión País`, visible solo para
`COORDINADOR_GENERAL` y `COORDINADOR_PAIS`).

### Capa de datos
- Migración `supabase/migrations/00014_dashboard_views.sql` (aplicada).
- 11 vistas de solo lectura, todas con `WITH (security_invoker = true)` y
  `GRANT SELECT ... TO authenticated`:
  - Población: por programa, por sede, geográfica (país→departamento→municipio).
  - Caracterización: pirámide edad×sexo (buckets), estrato, colegio/grado.
  - Equipo: roles activos, sedes sin coordinador.
  - Cumplimiento: consentimientos otorgados (solo %), duplicados por documento.
  - Tendencia temporal (por día; la app agrupa por semana/mes).
- **Sin** `SECURITY DEFINER` (las vistas heredan RLS de las tablas base), tal
  como exige el patrón RLS-first de `specs/Architecture.md`.

### Aplicación
- `src/modules/supervision/dashboard/`: `constants.ts`, `query-params.ts`, `types.ts`.
- `src/lib/dal/supervision.ts` (+ export en `src/lib/dal/index.ts`).
- `src/components/charts/`: `chart-card.tsx` (toggle accesible "Ver como tabla"),
  `charts.tsx` (recharts), `kpi-card.tsx`, `empty-state.tsx`.
- `src/components/dashboard/supervision/`: tabs (resumen, poblacion, caracterizacion,
  conversion, equipo, cumplimiento, tendencia), `supervision-tabs.tsx`,
  `global-filters.tsx`, `sede-list.tsx`, `geography-table.tsx`.
- `src/app/dashboard/supervision/`: `page.tsx` (layout+page integrados; Next 16 no
  expone `searchParams` en layouts, por eso se consolidó en la página), `loading.tsx`.

### Verificación
- `npm run lint` y `npm run build` (con typecheck) pasan sin errores.
- Vistas verificadas vía SQL; devuelven vacío en los conteos basados en
  `solicitudes` porque la BD actual solo tiene 1 solicitud en estado `pendiente`
  (esperado).
- Advisors de seguridad: no se introdujeron nuevas advertencias (las de
  `SECURITY DEFINER` son funciones preexistentes).

## Desviaciones acordadas con el usuario
- Se omitieron los tabs/funcionalidades de "Conversión, embudo y SLA" y "alumnos
  por tutor" (dependen del pipeline de 3 estados actual). El tab "Conversión y SLA"
  se dejó como placeholder informativo.
- La tab "Población" no incluye el desglose del embudo; muestra población
  consolidada (estudiantes = `solicitudes.estado = 'confirmado'`).

## Pendientes / diferidos (requieren features fuera de Fase A)
1. **Pipeline de solicitudes**: estados intermedios `contactado`, `cita_agendada`,
   etc. (features F09, F16, F17 del roadmap) para habilitar el tab **Conversión y
   SLA** y el funnel completo.
2. **Relación tutor ↔ estudiante** (`alumnos por tutor`), requiere entidad `tutores`
   / vínculo con `solicitudes`.
3. **RLS para `OFICIAL_DATOS`**: actualmente no tiene acceso de lectura a
   `solicitudes`, por lo que el dashboard devuelve vacío para ese rol. Se debe
   otorgar la política de lectura (o un alcance específico) cuando se decida el
   modelo de acceso de `OFICIAL_DATOS`.
4. **Rendimiento**: si el volumen supera ~100k solicitudes, materializar las
   vistas de conteo agregado con `pg_cron` (las vistas incluyen el comentario
   `-- TODO: materializar si >100k solicitudes`).
