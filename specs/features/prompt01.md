# Prompt de Implementación: Módulo de Gestión de Usuarios

> Úsalo como prompt para el agente/IDE que va a implementar el módulo (Claude Code u otro). Está redactado para ser autocontenido: incluye contexto, reglas de negocio, requisitos de seguridad y criterios de aceptación.

---

## Contexto del proyecto

Estoy construyendo el **Programa Social DFP**, un sistema multi-programa (Nueva Generación, Recién Convertido, Discipulado) sobre:

- **Next.js 16+** (App Router, Server Components + Server Actions por defecto, TypeScript estricto).
- **Supabase** como backend único (PostgreSQL + Auth + Storage + Edge Functions + pg_cron).
- Patrón arquitectónico: **monolito modular**, con un **Data Access Layer (DAL)** como única puerta a Supabase. En el código real el DAL vive en `src/lib/dal/*` (hoy `index.ts`, `profile.ts`) junto a los clientes Supabase en `src/lib/supabase/{client,server}.ts`; este módulo debe añadir **`src/lib/dal/admin.ts`** (cliente service_role, SOLO server, nunca en cliente) y **`src/lib/dal/memberships.ts`** (lecturas scope-aware).
- **RLS-first**: la autorización real vive en PostgreSQL (Row Level Security), la aplicación es una segunda capa, nunca la única barrera.
- Auditoría inmutable (`audit_log` append-only, triggers que bloquean UPDATE/DELETE) ya existe como módulo transversal y debe integrarse con toda mutación de este módulo.

Ahora necesito implementar el **módulo de Gestión de Usuarios** (coordinadores/tutores del backoffice — el público interesado NO tiene cuentas, eso no cambia).

---

## Modelo de roles y alcance (ya definido en el negocio — no reinterpretar)

Roles existentes en el sistema:

| Rol | Alcance territorial/funcional |
|---|---|
| `coordinador_general` | Global. Dirección + Oficial de Datos. |
| `coordinador_pais` | Todas las sedes de su país. |
| `coordinador_programa` | Un programa específico dentro de una sede específica (Nueva Generación / Recién Convertido / Discipulado). |
| `tutor` | Un grupo específico dentro de un programa/sede (acceso heredado por grupo, no por alumno individual). |
| `oficial_datos` | Global + logs + valores sensibles/psicosociales. |
| `psicosocial` | Casos asignados (rol se crea en esta fase aunque se puebla más adelante). |

Reglas de negocio que este módulo **debe** respetar (no son opcionales, ya están decididas):

- **RN-P01**: toda asignación de rol pertenece a exactamente un programa (salvo roles globales `coordinador_general`/`coordinador_pais`/`oficial_datos`).
- **RN-P07 — multi-rol con contexto activo**: un usuario puede tener **varios roles simultáneos** (ej. Coordinador de Programa A + Tutor de Programa B). Los permisos se evalúan siempre contra el **contexto activo** que el usuario selecciona al entrar (rol + programa + sede), nunca contra la unión de todos sus roles. El módulo debe modelar esto como una tabla de **membresías** (`user_roles` / `memberships`: `user_id + rol + sede_id? + programa_id? + pais_id?`), no como un campo `role` único en la tabla de usuarios.
- **S-A02**: un tutor pertenece a un solo programa (evita conflictos de acceso; si apoya otro programa, es una membresía adicional con contexto separado, no una excepción al modelo).
- **S-A07**: el catálogo de sedes/programas y la creación de cuentas de coordinador/tutor las administra `coordinador_general` (CRUD reservado, sin autogestión ni alta pública).
- Este módulo **no** crea el rol `psicosocial` con lógica funcional propia (eso es Fase 3); solo debe existir como valor de rol asignable en el catálogo, sin pantallas específicas todavía.

---

## Requisitos de seguridad (obligatorios, no negociables)

1. **RLS como barrera primaria**: cada política de acceso a `memberships`/`perfiles` (la identidad vive en `auth.users` + la tabla `perfiles`, no existe una tabla `users`) debe compararse contra `auth.uid()`, las membresías y el **contexto activo** — la aplicación nunca debe ser la única capa que impide, por ejemplo, que un `coordinador_programa` edite usuarios fuera de su sede/programa.
2. **Re-chequeo obligatorio en cada Server Action**: ninguna acción de mutación debe confiar en que la página ya validó sesión/rol. Cada Server Action revalida sesión, rol y alcance territorial antes de tocar datos.
3. **`service_role_key` solo en contexto server privilegiado** (`lib/dal/admin.ts` o Edge Functions), nunca en el cliente, nunca con prefijo `NEXT_PUBLIC_`. Úsala exclusivamente para operaciones que Auth requiere con privilegios elevados (invitar usuario, desactivar cuenta), no para lectura general. Las mutaciones de membresías usan funciones DB `SECURITY DEFINER` (no service_role) para conservar la identidad del actor y las reglas de RLS.
4. **Auditoría integrada desde el diseño**: toda creación, edición, cambio de rol, cambio de alcance (sede/programa) y desactivación de usuario debe escribir en `audit_log` dentro de la misma transacción de negocio (actor, rol, IP, user_agent, timestamp, qué cambió).
5. **Principio de mínimo privilegio**: un usuario nunca ve ni puede asignar un rol/alcance mayor al que su propio contexto activo le permite. Un `coordinador_programa` no puede crear otro `coordinador_programa` fuera de su sede, ni crear `coordinador_pais`/`coordinador_general`.
6. **Contraseñas y sesión**: alta de cuenta vía invitación (Supabase Auth `inviteUserByEmail` o equivalente), no autorregistro. Sesión por cookies gestionadas server-side con `Secure` + `SameSite=Lax`; el flag `HttpOnly` **no es aplicable** con `@supabase/ssr` (`createBrowserClient` lee la cookie de sesión vía `document.cookie`, recomendación oficial de Supabase), por lo que la defensa contra XSS se apoya en el cookie seguro, same-site y la práctica de no exponer datos al cliente. MFA opcional pero recomendado/forzable para `coordinador_general` y `oficial_datos`.
7. **Desactivación, no borrado físico**: dar de baja a un usuario debe ser un cambio de estado (`is_active = false` en perfil y membresías) que revoque acceso inmediatamente (sesión + RLS), preservando el historial de auditoría. No se elimina el registro.
8. **Validación única cliente/servidor**: usa **Zod** como contrato compartido para formularios de alta/edición de usuario y sus membresías, reutilizado entre el formulario (cliente) y la Server Action (servidor) — no dupliques reglas.
9. **Tests de RLS obligatorios**: cualquier política nueva para `memberships`/`perfiles` debe llevar su suite de tests con roles reales contra Supabase local, como gate bloqueante de CI (mismo criterio que el resto del sistema).

---

## Alcance funcional del módulo

### Incluido
1. **CRUD de usuarios del backoffice** (coordinadores y tutores), restringido según el rol del actor:
   - `coordinador_general`: alta/edición/desactivación de cualquier usuario, cualquier rol, cualquier alcance.
   - `coordinador_pais`: **solo lectura** del listado de su país (supuesto documentado: el negocio no otorgó alta/edición; se relaja solo si se define explícitamente).
   - `coordinador_programa`: sin capacidad de gestión de usuarios salvo que el negocio la otorgue explícitamente (por defecto, solo lectura de tutores de su programa).
2. **Gestión de membresías (rol + alcance)**: asignar, editar y revocar una membresía (rol + sede/programa/país) de forma independiente a la cuenta del usuario — un usuario puede tener 0, 1 o varias membresías activas.
3. **Selector de contexto activo** al iniciar sesión o cambiar de vista, cuando el usuario tiene más de una membresía activa (requisito de RN-P07). Debe quedar visible en el shell autenticado (breadcrumb o indicador persistente de "rol + programa + sede activos").
4. **Invitación de nuevos coordinadores/tutores** por correo (vía Supabase Auth), con expiración del enlace de invitación.
5. **Desactivación/reactivación de cuentas**, con revocación inmediata de sesión activa.
6. **Listado y detalle de usuarios** filtrable por rol, sede, programa, estado (activo/inactivo) — respetando el alcance del actor vía RLS.
7. **Registro de auditoría visible** para cada usuario (quién lo creó, últimos cambios de rol/alcance) — puede ser una vista de solo lectura que consulta el módulo de auditoría ya existente, no una reimplementación.

### Explícitamente fuera de alcance de este módulo
- Autoregistro público o cuentas para el rol `Alumno` (no existen en ninguna fase actual de backoffice).
- Lógica funcional del rol `psicosocial` (Fase 3) más allá de que exista como valor de catálogo.
- Notificaciones push/recordatorios (eso es del módulo de notificaciones, F17/M7).
- Panel de "quién gestiona a quién" jerárquico visual (fuera de MVP salvo que se pida explícitamente).

---

## Consideraciones técnicas específicas

- Sigue la estructura de carpetas ya establecida: lógica de negocio en `modules/usuarios/` (o el nombre de módulo que corresponda), acceso a datos exclusivamente vía `lib/dal/`, componentes en `components/`.
- Server Components para lectura (listados, detalle), Server Actions para toda mutación (alta, edición, cambio de rol, desactivación).
- El layout del dashboard ya recarga rol + sedes desde DB en cada navegación (no confía solo en el JWT) — la gestión de usuarios debe alimentar exactamente esa fuente de verdad, sin crear un mecanismo paralelo.
- Reutiliza los componentes compartidos ya definidos (tablas, badges de estado, toasts, modal de detalle) en vez de crear variantes nuevas.
- Accesibilidad WCAG 2.1 AA aplica también a este módulo (formularios de alta, selector de contexto, tablas).

---

## Entregables esperados

1. Esquema de tablas propuesto (`perfiles` extendido de Auth, `memberships`, `active_context`) con políticas RLS documentadas por operación (SELECT/INSERT/UPDATE) y por rol.
2. Server Actions con su validación Zod y su integración con `audit_log`.
3. Componentes de UI: listado de usuarios, formulario de alta/edición, gestor de membresías, selector de contexto activo.
4. Casos de test de RLS (mínimo: un `coordinador_programa` no puede ver/editar usuarios de otra sede u otro programa; un `tutor` no puede acceder a esta sección en absoluto salvo lectura de sí mismo).
5. Lista explícita de supuestos tomados donde el negocio no especificó algo (siguiendo el mismo formato de tabla de "Supuestos" ya usado en el resto del proyecto), en vez de asumir silenciosamente.

---

## Instrucción final para el agente implementador

Antes de escribir código, valida contra este prompt cualquier decisión que no esté explícitamente cubierta aquí, y decláralo como supuesto en vez de improvisar silenciosamente. Prioriza que ninguna vista o acción exponga datos fuera del alcance del rol activo, incluso en escenarios de error o carga parcial (fail closed, no fail open).

---

## Addendum: estado de implementación verificado

- **Esquema aplicado a la DB**: migraciones `supabase/migrations/00004_add_roles.sql` (enum roles) y `00005_memberships.sql` (tablas `memberships` + `active_context`, helpers `user_role()/ctx_*()`, RPC `crear_membresia/editar_membresia/revocar_membresia/seleccionar_contexto` como únicas vías de mutación, policies RLS, grants: authenticated SOLO SELECT sobre membership/active_context, auditoría integrada).
- **Gate de tests RLS bloqueante**: `supabase/tests/rls_memberships.sql` — simula `anon` y `authenticated` con JWT per-rol sobre fixtures autocontenidas (cubre entregable #4: aislamiento anon, alcance `coordinador_general`/`coordinador_pais`/`coordinador_programa`, mutaciones restringidas al `coordinador_general`, cambio de contexto activo). Corre en una transacción; PASS = `RLS_MEMBERSHIPS_TESTS_PASS`; cualquier fallo aborta la transacción y deja la DB sin residuos.
- **Semántica de país verificada (supuesto S-16)**: el alcance de `coordinador_pais` se resuelve vía `memberships.country_id` del contexto activo: ve únicamente a usuarios con una membresía del mismo país (p. ej. otros coordinadores de ese país). NO resuelve por sede/ciudad, por lo que un coordinador de país **no** ve tutores ni coordinadores de programa (no tienen `country_id` en su membresía). Si el negocio requiere que el coordinador de país vea a tutores locales, debe definirse una regla de resolución país→sede→ciudad y adaptar `in_ctx_country()` + `perfiles_select_pais`.
- **Pendiente operativo**: `.env.local` requiere `SUPABASE_SERVICE_ROLE_KEY` poblada para invitar usuarios y listar cuentas (`lib/dal/admin.ts` lanza `SERVICE_ROLE_KEY_MISSING` en caso contrario; la página `/dashboard/usuarios` muestra un banner de error controlado).