# Checklist de Validación Responsive

Este documento registra el estado actual del diseño responsive de cada vista del sistema,
con el objetivo de **detectar y listar** problemas pendientes. No implementa fixes,
solo sirve como fuente de verdad para iteraciones posteriores.

## Convenciones

- Breakpoints usados por Tailwind v4 (defaults): `sm` 640px · `md` 768px · `lg` 1024px · `xl` 1280px · `2xl` 1536px
- Estado:
  - ✅ **Bueno** — el patrón responsive está implementado. Solo verificar manualmente.
  - ⚠️ **Pobre/No** — faltan breakpoints o hay desbordes. Requiere fix.
- Dispositivos objetivo para QA: 375px (móvil), 768px (tablet), 1024px+ (desktop).

## Checklist por vista

| Vista | Ruta/Target | Estado | Notas y fixes detectados |
|---|---|---|---|
| Login | `/login` | ✅ | Split panel `md:flex-row`, logo móvil `md:hidden`, padding `p-4 sm:p-6 md:p-8`, form `max-w-[300px]`. Solo verificación. |
| Dashboard genérico | `/dashboard` | ✅ | Estadísticas `sm:grid-cols-2 lg:grid-cols-3`, actividad `lg:grid-cols-2`, accesos rápidos `grid-cols-2`. Verificación. |
| Dashboard supervisión | `/dashboard` | ✅ | Tabs `flex-wrap overflow-x-auto`, filtros `sm:grid-cols-2 lg:grid-cols-6`, KPIs `sm:grid-cols-2 lg:grid-cols-4`, tablas `overflow-x-auto`. Verificación. |
| Estudiantes — bandeja | `/dashboard/estudiantes` | ✅ **Corregido** | Cards móviles en `<md` (grid 1/2 col), tabla en `md+`, columna **Acciones sticky** (derecha, con sombra) para que no quede cortada por el scroll, columnas **Vía y Recibida ocultas <lg**, filtro de sede `w-full sm:w-56`, modales con scroll `max-h-[90dvh]`, touch targets `pointer-coarse` (44px). |
| Estudiantes — nuevo | `/dashboard/estudiantes/nuevo` | ✅ | Form `sm:grid-cols-2`, padding `p-5 sm:p-6`. Verificación. |
| Programas | `/dashboard/programas` | ✅ | Grid `sm:grid-cols-2 lg:grid-cols-3`. Verificación. |
| Seguimiento | `/dashboard/seguimiento` | ✅ **Corregido** | `grid-cols-1 sm:grid-cols-3` con separadores responsivos (borde inferior en móvil, lateral en `sm+`). |
| Configuración | `/dashboard/configuracion` | ✅ | Stack vertical `space-y-6` ya responsivo; sin cambios requeridos. |
| Catálogo — sedes | `/dashboard/catalogos/sedes` | ✅ | Form `sm:grid-cols-2 lg:grid-cols-3`, listado `flex-wrap`. Verificación. |
| Catálogo — programas | `/dashboard/catalogos/programas` | ✅ | Form `sm:grid-cols-2`, cards `sm:grid-cols-2 lg:grid-cols-3`. Verificación. |
| Catálogo — territorio | `/catalogo/territorio` | ✅ **Corregido** | Cards móviles en `<md` (grid 1/2 col), tabla en `md+`, columna **Acciones sticky** (derecha), columna **Código oculta <lg**, paginación compartida, dialog con scroll `max-h-[90dvh]`. |
| Usuarios | `/usuarios` | ✅ **Corregido** | Vista de tarjetas en `<md`, tabla en `md+`, columna **Acciones sticky** (derecha), columnas **Correo y Programa ocultas <lg**, paginación compartida, `PageHeader` apilable, dialog con scroll. Verificación final. |
| Perfil | `/perfil` | ✅ | `max-w-4xl mx-auto`, campos `sm:grid-cols-2`, dialogs `max-w-lg/md`. Revisar header avatar+nombre+editar en `<sm`. |
| Registro — landing | `/registro` | ✅ | `max-w-3xl mx-auto`, pasos `sm:grid-cols-3`, badges `flex-wrap`. Verificación. |
| Registro — solicitud | `/registro/solicitud` | ✅ | `max-w-3xl mx-auto`, form `sm:grid-cols-2`, title `text-2xl sm:text-3xl`. Verificación. |
| Logout | `/logout` | ✅ | Card `max-w-md`, botones `flex-col gap-2`. Verificación. |
| 404 | `/not-found` | ✅ | `@media (max-width:480px)` para tipografía/ilustración, canvas resize. Verificación. |

## Componentes compartidos

| Componente | Archivo | Estado | Notas |
|---|---|---|---|
| `PageHeader` | `src/components/dashboard/page-header.tsx` | ✅ **Corregido** | Apila título+acción en `<sm`, breadcrumbs con `flex-wrap`. |
| `StatCard` | `src/components/dashboard/stat-card.tsx` | ✅ | Sin breakpoints propios, pero vive dentro de grids responsive. |
| `KpiCard` | `src/components/charts/kpi-card.tsx` | ✅ | Ídem StatCard. |
| `ChartCard` | `src/components/charts/chart-card.tsx` | ✅ | Contenedor usa `ResponsiveContainer`+`overflow-x-auto`. |
| Dashboard shell (sidebar+header) | `src/components/dashboard/*` | ✅ **Corregido** | **Rail de iconos en 768–1023px** (`md:w-16 lg:w-64`, textos/logo/usuario/contexto ocultos en la banda, tooltips `title`), drawer móvil `<md` con backdrop, hamburguesa `md:hidden`, margen de contenido `md:ml-16 lg:ml-64`, `h-dvh`. Layout condensado **por ancho para todos los dispositivos** (ya no por detección de iPad). |

## Vista previa de acciones pendientes (para iteraciones futuras)

| Prioridad | Vista | Fix sugerido |
|---|---|---|
| — | Todas las vistas listadas | ✅ **Implementado.** Ningún fix pendiente por responsive. Mantener el checklist como referencia de QA manual al cambiar componentes compartidos (`PageHeader`, `Card`, `Table`). |

## Hydration mismatch en `/login` (`data-atm-ext-installed`)

**Veredicto:** No es un bug del código. El atributo `data-atm-ext-installed="1.30.02"` lo inyecta la extensión de navegador **Automa (ATM)** en el `<body>` entre el render del servidor y la hidratación del cliente, causando un `hydration mismatch` inofensivo en `src/app/layout.tsx:34`. No afecta funcionalidad.

**Acción:** Ninguna (documentado). Verificar en modo incógnito o con extensiones desactivadas, donde la advertencia desaparece. Los cambios responsive previos no tocan este `RootLayout`, por lo que el error es independiente de ellos.

## Cambios recientes (build)

| Vista | Archivo modificado | Resumen |
|---|---|---|
| Shell + sidebar | `src/components/dashboard/sidebar.tsx`, `sidebar-item.tsx`, `shell.tsx`, `header.tsx` | Rail de iconos `md:w-16 lg:w-64` por ancho (todos los dispositivos), drawer `<md`, hamburguesa `md:hidden`, margen `md:ml-16 lg:ml-64`, `title` en ítems del rail. |
| Tablas | `bandeja-solicitudes.tsx`, `usuarios-content.tsx`, `territorio-table.tsx` | Columna **Acciones sticky** derecha con sombra (`right-0` + `bg-card`/`bg-muted`), columnas secundarias ocultas `<lg` (Vía/Recibida, Correo/Programa, Código). |
| Touch targets | `src/components/ui/button.tsx`, `input.tsx`, `select.tsx`, `sidebar.tsx`, `sidebar-item.tsx` | `pointer-coarse:h-11/w-11` (44px) en botones/inputs/selects/nav, feedback `active:`, botones X de diálogos. |
| iOS | `src/components/estudiantes/cargue-masivo-form.tsx` | Fix cargue masivo: input file `sr-only` + `ref.click()`; quitado `download` del enlace de plantilla. |
| Limpieza | `src/lib/device.ts`, `src/lib/use-device.ts`, `layout.tsx`, `globals.css` | **Eliminada** la detección de dispositivo (`data-device`, variantes `ipad:`/`tablet:`). Layout 100% por ancho. |
| Estudiantes | `src/components/estudiantes/bandeja-solicitudes.tsx` | Cards móviles en `<md`, tabla en `md+`, modales con scroll `max-h-[90dvh]`. |
| Territorio | `src/components/catalogos/territorio-table.tsx` | Cards móviles en `<md`, tabla en `md+`, dialog scroll. |
| Seguimiento | `src/app/dashboard/seguimiento/page.tsx` | Grid estadísticas responsivo `grid-cols-1 sm:grid-cols-3`. |
| Configuración | — | Sin cambios (ya responsivo). |

## Cómo validar

Validar cada vista en tres anchos (375px / 768px / ≥1024px) con DevTools o dispositivos reales, verificando:

1. Sin desborde horizontal (`overflow-x`) en el body.
2. Elementos interacción (botones/links) con área táctil ≥ 44px y no solapados.
3. Tablas: scroll horizontal funcional o fallback de cards.
4. Sidebar: drawer abre/cierra correctamente en móvil; rail de iconos en 768–1023; completa en ≥1024.
5. Textos truncados correctamente (no cortados a mitad por contenedor).