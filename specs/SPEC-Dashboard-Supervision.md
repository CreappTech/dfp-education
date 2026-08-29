# Spec de Implementación: Dashboard de Supervisión (F12 extendido)

> Prompt/spec listo para pasar a OpenCode (o cualquier agente de código) como tarea de implementación.
> Contexto del proyecto: Programa Social DFP — Next.js 16 + Supabase (RLS-first). Este documento asume que `Architecture.md`, `Features.md`, `Business.md` y `PRD-Sistema-Registro-Estudiantes-Iglesia.md` están disponibles en el repo como fuente de verdad y deben leerse antes de codear.

---

## 0. Instrucción para el agente (leer primero)

Antes de escribir código:
1. Lee `specs/Architecture.md`, `specs/Features.md` y `specs/Business.md` completos. Este spec **extiende Feature 12 (Dashboard País/Región)** y toca parcialmente F09 (Bandeja Local) y F15 (Consola Global) solo para lectura agregada — **no modifiques la lógica de esos módulos**, solo consume sus datos vía nuevas vistas SQL de solo lectura.
2. Respeta el stack fijo: Next.js 16 App Router, Server Components por defecto, Supabase (RLS), Tailwind 4, shadcn/ui, TypeScript estricto. No introduzcas librerías de gráficos pesadas sin justificar — usa **Recharts** (ya compatible con el ecosistema React del proyecto) o **shadcn/ui charts** (que internamente usa Recharts).
3. **Ningún componente de cliente debe llamar a Supabase directamente.** Todo dato pasa por Server Components que consultan a través de `lib/dal/server.ts`, que a su vez respeta RLS con el JWT del usuario autenticado. No uses `lib/dal/admin.ts` (service role) para este dashboard bajo ninguna circunstancia — el dashboard debe funcionar dentro de los límites de lo que el rol autenticado puede ver.
4. El dashboard es **multi-rol**: lo que ve un `coordinador_pais` (su territorio) no es lo que ve un `coordinador_general`/`oficial_datos` (global). No hay una vista "para todos" — cada tab debe funcionar con filtros que ya vienen acotados por RLS, y la UI debe ocultar/ajustar filtros que el rol no puede usar (ej. un `coordinador_pais` no debe poder elegir "otro país" en el filtro).
5. Nunca expongas valores de consentimientos sensibles (salud, bienestar emocional, diferenciales) como datos nominales — solo agregados/porcentajes, tal como exige RN-07/ADR-08.

---

## 1. Objetivo de la tarea

Implementar un dashboard de supervisión con navegación por **tabs** (no todo visible a la vez), ubicado en `app/(dashboard)/supervision/dashboard/`, que permita a los roles `coordinador_pais`, `coordinador_general` y `oficial_datos` identificar de un vistazo el estado de la captación, la población y el equipo, con capacidad de filtrar por sede, programa, país/departamento/municipio y rango de fechas.

---

## 2. Estructura de navegación (tabs)

Implementar con el componente `Tabs` de shadcn/ui. Persistir el tab activo en la URL (`?tab=resumen`) para que sea compartible y respete back/forward, siguiendo la convención ya usada en filtros de bandeja (Architecture.md → "Estados globales: filtros de bandeja en URL").

| Orden | Tab (key URL) | Título visible |
|---|---|---|
| 1 | `resumen` | Resumen |
| 2 | `poblacion` | Población |
| 3 | `caracterizacion` | Caracterización |
| 4 | `conversion` | Conversión y SLA |
| 5 | `equipo` | Equipo |
| 6 | `cumplimiento` | Cumplimiento |
| 7 | `tendencia` | Tendencia |

Filtros globales (persisten entre tabs, también en URL): rango de fechas, país, departamento/municipio, sede, programa. Los valores disponibles en cada selector deben salir de una consulta acotada por RLS (el usuario solo ve las opciones de su alcance).

---

## 3. Detalle por tab

### 3.1 Tab "Resumen"
Fila de tarjetas KPI (componente `Card` de shadcn/ui) en grid responsive:
- Total estudiantes matriculados
- Tasa de conversión (nuevo → matriculado) en %
- % SLA cumplido (contactados <48h)
- Solicitudes vencidas sin contacto (alerta roja si >0)
- Sedes sin coordinador asignado (alerta si >0)

Debajo: mini gráfico de tendencia (línea, últimos 30 días) de nuevas solicitudes.

### 3.2 Tab "Población"
- Gráfico de barras: estudiantes por programa (Nueva Generación / Recién Convertido / Discipulado)
- Gráfico de barras horizontal: estudiantes por sede (top 15, con opción "ver todas")
- Tabla + mapa opcional (si hay tiempo): estudiantes por país → departamento → municipio, con drill-down (clic en país filtra departamentos)
- Total como número grande arriba de cada bloque

### 3.3 Tab "Caracterización"
- **Gráfico de tornado/pirámide poblacional**: eje Y = rangos de edad (agrupar en buckets: 0-4, 5-9, 10-13, 14-17, 18-25, 26-35, 36-50, 51+), barras horizontales opuestas Hombres (izquierda) vs Mujeres (derecha). Implementar con Recharts `BarChart` con una serie de valores negativos para el lado izquierdo (patrón estándar de pirámide poblacional).
- Gráfico de barras: distribución por estrato
- Tabla simple: distribución por colegio/grado (top 10)

### 3.4 Tab "Conversión y SLA"
- **Funnel** (usar `visualize` o un componente de barras decrecientes si no hay componente funnel nativo en shadcn): `nuevo → contactado → cita_agendada → documentacion_verificada → matriculado`, con conteo y % de caída entre cada etapa.
- Gráfico de pastel o barras: motivos de rechazo (duplicado, fuera de rango de edad, no presenta documentos, otro)
- Tarjeta: % contactados <48h, % escalados a 72h
- Tabla: solicitudes actualmente vencidas (>48h sin contacto), con sede y coordinador responsable — sin datos nominales del titular más allá de lo que ya ve ese rol en bandeja.

### 3.5 Tab "Equipo"
- Tarjetas: total coordinadores (desglosado por nivel: programa/país/general), total tutores
- Gráfico de barras: alumnos por tutor (para detectar sobrecarga) — ordenar descendente, resaltar outliers
- Tabla/alerta: sedes sin coordinador de programa asignado
- Gráfico de barras: solicitudes activas por coordinador de programa (carga operativa)

### 3.6 Tab "Cumplimiento"
- Tarjetas de % agregado: consentimientos sensibles otorgados, imagen/video otorgado, testimonios otorgado, transferencia internacional autorizada — **solo porcentajes, nunca listados nominales**
- Tabla: alertas de posible duplicado (tipo+número de documento) pendientes de revisión
- Indicador: % de fichas con campos incompletos (calidad de datos)

### 3.7 Tab "Tendencia"
- Gráfico de línea: nuevas solicitudes por semana/mes, con comparativo period-over-period (línea punteada del periodo anterior superpuesta)
- Selector de granularidad: semana / mes

---

## 4. Capa de datos (Supabase)

Crear **vistas SQL de solo lectura** (no tablas) en una nueva migración `supabase/migrations/xxxx_dashboard_views.sql`, todas con RLS heredado de las tablas base (las vistas en Postgres respetan RLS de las tablas subyacentes por defecto si se crean sin `SECURITY DEFINER`; **no usar `SECURITY DEFINER`** en estas vistas, justamente para no saltarse RLS):

Vistas sugeridas (nombrar con prefijo `v_dashboard_`):
- `v_dashboard_poblacion_programa`
- `v_dashboard_poblacion_sede`
- `v_dashboard_poblacion_geografia`
- `v_dashboard_caracterizacion_edad_sexo`
- `v_dashboard_caracterizacion_estrato`
- `v_dashboard_funnel_estados`
- `v_dashboard_motivos_rechazo`
- `v_dashboard_sla_cumplimiento`
- `v_dashboard_equipo_carga` (alumnos por tutor, solicitudes por coordinador)
- `v_dashboard_sedes_sin_coordinador`
- `v_dashboard_cumplimiento_consentimientos` (solo agregados/%, jamás valores individuales)
- `v_dashboard_duplicados_pendientes`
- `v_dashboard_tendencia_temporal`

Cada vista debe ser explícita en excluir columnas PII innecesarias para el gráfico que la consume (mismo principio que ADR-08/RN-10 aplicado a exportación CSV).

En `lib/dal/server.ts`, agregar funciones tipadas (`getPoblacionPorPrograma()`, `getFunnelEstados()`, etc.) que consulten estas vistas con el cliente server autenticado. Todas reciben los filtros globales (fechas, sede, programa, geografía) como parámetros.

---

## 5. Estructura de archivos a crear

```
src/
├── app/(dashboard)/supervision/dashboard/
│   ├── page.tsx                        # Server Component, lee filtros de searchParams
│   ├── loading.tsx                     # Skeleton por tab
│   └── layout.tsx                      # Filtros globales persistentes
├── modules/supervision/
│   ├── dashboard/
│   │   ├── queries.ts                  # Funciones DAL específicas del dashboard
│   │   ├── types.ts                    # Tipos TS de cada dataset
│   │   └── constants.ts                # Buckets de edad, colores, catálogo motivos rechazo
├── components/
│   ├── charts/
│   │   ├── population-pyramid-chart.tsx
│   │   ├── funnel-chart.tsx
│   │   ├── trend-line-chart.tsx
│   │   └── kpi-card.tsx
│   └── dashboard/
│       ├── dashboard-tabs.tsx          # Client Component: maneja tab activo en URL
│       ├── global-filters.tsx          # Client Component: filtros compartidos
│       ├── tab-resumen.tsx
│       ├── tab-poblacion.tsx
│       ├── tab-caracterizacion.tsx
│       ├── tab-conversion-sla.tsx
│       ├── tab-equipo.tsx
│       ├── tab-cumplimiento.tsx
│       └── tab-tendencia.tsx
supabase/
└── migrations/
    └── <timestamp>_dashboard_views.sql
```

Cada `tab-*.tsx` es un Server Component async que llama a su(s) query(s) correspondiente(s) y pasa datos ya resueltos a un componente de chart cliente (`"use client"`) solo para la parte interactiva (tooltips, hover).

---

## 6. Consideraciones de rendimiento

- Envolver cada bloque de tab en `<Suspense>` con skeleton propio, siguiendo el patrón ya definido en Architecture.md ("KPIs cargan independientes del detalle").
- Los conteos agregados pesados (funnel, tendencia) son candidatos a vista materializada refrescada por `pg_cron` si el volumen crece — dejar comentario `-- TODO: materializar si >100k solicitudes` en la migración, pero no implementarlo en esta primera iteración.
- Paginación keyset en la tabla de "solicitudes vencidas" y "duplicados pendientes" (nunca cargar todo el listado).

---

## 7. Accesibilidad

- Cumplir WCAG 2.1 AA (S-08/S-A08 en los specs de negocio): todo gráfico debe tener una alternativa textual (tabla de datos oculta accesible vía `aria-describedby` o un toggle "ver como tabla").
- Contraste de colores verificado, especialmente en el gráfico de pirámide (dos colores para Hombres/Mujeres) y en el semáforo de SLA.

---

## 8. Criterios de aceptación

- [ ] Los 7 tabs están implementados y navegables sin recargar la página completa (solo cambia el segmento visible)
- [ ] El tab activo y los filtros persisten en la URL
- [ ] Ningún componente cliente hace fetch directo a Supabase; todo pasa por Server Components + DAL
- [ ] Las vistas SQL no usan `SECURITY DEFINER` y se verifica manualmente que un `coordinador_pais` de un país no ve datos de otro país al probarlas
- [ ] El tab "Cumplimiento" nunca renderiza un valor nominal de consentimiento sensible, solo porcentajes agregados
- [ ] Todos los gráficos tienen loading state (`<Suspense>` + skeleton) y estado vacío manejado
- [ ] Pasa `pnpm lint`, `pnpm typecheck` y los tests de RLS existentes en CI sin romper nada (ADR-13)
- [ ] Responsive: los tabs y gráficos son usables en desktop (uso administrativo principal) y no se rompen en tablet

---

## 9. Orden de implementación sugerido

1. Migración SQL con las vistas `v_dashboard_*` + tests RLS manuales de cada una
2. `lib/dal` con las funciones tipadas
3. Layout + filtros globales + persistencia en URL
4. Tab "Resumen" (el más simple, valida el patrón end-to-end)
5. Tabs "Población" y "Caracterización" (gráficos estándar)
6. Tab "Conversión y SLA" (funnel, el componente más complejo)
7. Tabs "Equipo" y "Cumplimiento"
8. Tab "Tendencia"
9. Pase de accesibilidad y responsive
