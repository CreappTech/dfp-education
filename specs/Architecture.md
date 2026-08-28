# Arquitectura del Proyecto

> **Programa Social DFP — Fase 1: Registro e Intake de Estudiantes**
> Fuente de verdad técnica derivada de `specs/Business.md`. Este documento define CÓMO se construirá el sistema; el QUÉ y el PORQUÉ del negocio vive en Business.md.

---

## Resumen Arquitectónico

El sistema es una **aplicación web full-stack** construida como un **monolito modular sobre Next.js 16**, con **Supabase como Backend-as-a-Service único** (PostgreSQL + Auth + Storage + Edge Functions + pg_cron). No hay backend independiente: el servidor de Next.js actúa como capa de aplicación (validación, orquestación, reglas de negocio) y Supabase actúa como capa de persistencia y autorización de datos (RLS).

**Decisiones estructurales principales:**

1. **Un solo despliegue frontend+backend** (Next.js en Vercel) que consume un único proveedor de datos (Supabase). Elimina orquestación de microservicios, colas de mensajes y servidores dedicados: la Fase 1 es un MVP con un equipo pequeño y un dominio acotado.
2. **Seguridad RLS-first**: la autorización territorial (RBAC + TBAC por `sede_id`) se aplica **en la base de datos** mediante Row Level Security, no solo en la aplicación. La aplicación nunca confía en sus propios checks como única barrera (Business.md: riesgo crítico "Coordinador local ve datos sensibles por error de RLS").
3. **Auditoría inmutable a nivel DB**: la tabla de log usa triggers que bloquean UPDATE/DELETE; la escritura ocurre dentro de la misma transacción de cada acción (RN-06/M6).
4. **Server-first rendering**: Server Components + Server Actions como patrón por defecto; Client Components solo donde hay interactividad real (formulario multi-paso, modales de gestión).
5. **Separación física de datos sensibles**: los valores de consentimientos sensibles (salud, bienestar emocional, diferenciales) viven en una estructura de datos separada de la solicitud visible, de modo que RN-07 se cumple por diseño de esquema y no por lógica de presentación.

El alcance técnico cubre exclusivamente la Fase 1 (intake + bandejas de gestión). Las fases futuras (matrícula, e-learning, caracterización psicosocial) se apoyan en esta base sin rediseño: el monolito modular permite extraer módulos si el volumen lo justifica.

---

## Tipo de Aplicación

**Aplicación Web Full-Stack (PWA responsive, móvil primero).**

| Criterio | Decisión | Justificación |
|---|---|---|
| Plataforma | Web responsive | Business.md excluye app móvil nativa ("PWA responsive sí"). El interesado llega por link/redes/social desde cualquier dispositivo; el coordinador gestiona desde escritorio principalmente. |
| Naturaleza | Full-stack | El mismo proyecto Next.js sirve UI pública, dashboards autenticados y endpoints de mutación (Server Actions / Route Handlers). |
| Instalable | PWA ligera | Manifest + service worker básico para uso en campo con conectividad irregular (sedes rurales/internacionales); sin funcionalidad offline crítica en Fase 1. |
| Usuarios concurrentes | Bajo/mediano | Miles de pre-registros al mes a nivel nacional; decenas de coordinadores. No justifica arquitecturas distribuidas. |

---

## Arquitectura General

**Monolito Modular con capa de persistencia gestionada (BaaS).**

```
┌─────────────────────────────────────────────────────────┐
│                    VERCEL (Edge/Node)                    │
│  ┌───────────────────────────────────────────────────┐  │
│  │              NEXT.JS 16 (Monolito Modular)         │  │
│  │                                                    │  │
│  │  proxy.ts ──► rate limit · guard de sesión        │  │
│  │  app/(public)   → Server Components + Actions     │  │
│  │  app/(dashboard)→ Server Components + Actions     │  │
│  │  modules/*      → lógica de negocio por módulo    │  │
│  │  lib/dal/*      → Data Access Layer (única puerta │  │
│  │                   a Supabase, siempre con check   │  │
│  │                   de sesión/rol)                  │  │
│  └──────────────────────┬────────────────────────────┘  │
└─────────────────────────┼───────────────────────────────┘
                          │ (anon key + JWT / service role solo server)
┌─────────────────────────▼───────────────────────────────┐
│                     SUPABASE                             │
│  PostgreSQL (+RLS, triggers audit, máquina de estados)   │
│  Auth (solo coordinadores, MFA opcional)                 │
│  Storage (bucket privado: soportes escaneados)           │
│  Edge Functions (emails vía Resend, lógica sensible)     │
│  pg_cron (SLA 48h/72h, recordatorios, purgas)            │
└─────────────────────────┬───────────────────────────────┘
                          │
              ┌───────────┴───────────┐
              ▼                       ▼
        RESEND (email)       CLOUDFLARE TURNSTILE
```

**Por qué monolito modular y no alternativas:**

| Alternativa descartada | Razón |
|---|---|
| Microservicios | Equipo pequeño, un solo dominio, un proveedor de datos. La complejidad operativa (deploy, tracing, contratos entre servicios) no aporta valor en Fase 1. |
| Serverless puro (funciones sueltas) | Next.js ya ejecuta funciones serverless bajo el capó; añadir otro runtime fragmentaría la lógica de negocio. |
| Clean/Hexagonal completa | Sobre-ingeniería para CRUD + máquina de estados. Se adopta una versión pragmática: módulos con límites claros y un Data Access Layer único, sin puertos/adaptadores formales. |
| CQRS | No hay asimetría lectura/escritura que lo justifique; los dashboards son consultas filtradas simples con paginación. |

La **modularidad** se logra por convención de carpetas y reglas de dependencia (un módulo no importa las entrañas de otro, solo su API pública), no por infraestructura.

---

## Principios Arquitectónicos

1. **Simplicidad antes que complejidad**: dos productos (Vercel + Supabase) + tres servicios auxiliares justificados (Resend, Turnstile, GitHub). Nada más.
2. **Seguridad desde el diseño**: RLS como barrera primaria, datos sensibles físicamente separados, auditoría inmutable en DB, secretos jamás en cliente.
3. **Convención antes que configuración**: estructura de carpetas App Router estándar de Next.js; naming consistente módulo-feature.
4. **Bajo acoplamiento, alta cohesión**: cada módulo expone una interfaz mínima; el acceso a datos pasa exclusivamente por el DAL.
5. **La DB es la última línea de defensa**: toda regla crítica (estados RN-06, permisos RN-04/RN-07, inmutabilidad M6) se refuerza con constraints/triggers en PostgreSQL, aunque también exista en la aplicación.
6. **Server por defecto**: renderizar y computar en el servidor; enviar JavaScript al cliente solo cuando hay interacción real.
7. **Cumplimiento legal como requisito no funcional de primera clase**: cada decisión técnica debe poder explicarse ante Ley 1581 / C-748/11 (trazabilidad, minimización, granularidad de consentimientos).
8. **Preparado para crecer, sin construir por adelantado**: i18n, multi-instancia por país y nuevos roles se anticipan en el diseño (columnas de territorio, contexto de rol) pero no se implementan.

---

## Stack Tecnológico

### Frontend
| Tecnología | Versión | Por qué |
|---|---|---|
| **Next.js** | 16.x (≥ 16.2.6 por parches de seguridad) | Framework full-stack único: App Router, Server Components, Server Actions, Turbopack. Requisitos: Node.js ≥ 20.9 LTS, TypeScript ≥ 5.1. |
| **React** | 19.2 (incluido con Next 16) | React Compiler estable (memoización automática), `useActionState` para formularios con progressive enhancement. |
| **TypeScript** | 5.x | Tipado estricto end-to-end; contratos compartidos entre formularios y acciones de servidor. |
| **Tailwind CSS** | 4.x | Estil utility-first, coherente con shadcn/ui, sin runtime CSS. |
| **shadcn/ui** | latest | Componentes accesibles (Radix) copiados al repo: control total para cumplir WCAG 2.1 AA en el formulario público. |
| **react-hook-form + Zod** | latest | Formularios multi-paso con validación; **Zod define el contrato único** reutilizado en cliente y en Server Actions (misma validación en ambos lados, exigida por Business.md). |

### Backend
| Tecnología | Por qué |
|---|---|
| **Next.js Server Actions / Route Handlers** | Mutaciones (crear solicitud, transiciones de estado) viajan por Server Actions con validación Zod + re-chequeo de autorización; Route Handlers solo para webhooks y endpoints que requieren URL pública. |
| **Supabase PostgreSQL** | Base relacional con RLS (RBAC+TBAC), triggers para auditoría inmutable y máquina de estados, secuencias para radicados, vistas para reportes anonimizados. |
| **Supabase Auth** | Solo coordinadores: email/password + MFA opcional. El público **no** tiene cuentas (decisión de negocio). |
| **Supabase Storage** | Bucket privado para soportes escaneados (registro civil, cédulas, documentos de custodia); acceso mediante URLs firmadas de corta vida generadas server-side. |
| **Supabase Edge Functions** | Lógica que no debe vivir en el cliente ni exponer claves: envío de emails (Resend), verificación server-side de Turnstile, tareas programadas. |
| **pg_cron** | Jobs en DB: detección SLA 48h/72h (RN-05), recordatorios, limpieza de rate-limits expirados. |

### Servicios auxiliares (justificados por requisitos de negocio)
| Servicio | Requisito que atiende |
|---|---|
| **Resend** | Emails transaccionales M7: confirmación con radicado, notificación a coordinador, recordatorios SLA. Supabase no envía correo arbitrario por sí solo. Invocado desde Edge Functions (API key nunca en Next.js client). |
| **Cloudflare Turnstile** | Anti-bot del formulario público (MVP item 13): gratuito, invisible, sin fricción; verificación server-side en la Server Action de creación. |
| **GitHub + GitHub Actions** | Control de versiones y CI/CD: lint, typecheck, tests (incluidos tests de RLS contra Supabase local) como gate obligatorio antes de deploy. |

### Infraestructura y calidad
| Área | Herramienta |
|---|---|
| Hosting frontend/app | **Vercel** (deploy automático, preview environments por PR, edge network global — necesario para sedes internacionales). |
| Base de datos / Auth / Storage / Functions | **Supabase Cloud** (región primaria cercana a Colombia; PITR habilitado). |
| Desarrollo local | Supabase CLI (stack local Docker) + `next dev` con Turbopack. |
| Testing | Vitest (unidades y Server Actions), Testing Library (componentes), Playwright (E2E flujos críticos: envío adulto/menor, transiciones de estado), **tests de RLS con roles reales contra Supabase local** (obligatorio en CI — mitigación del riesgo crítico RN-07). |
| Lint/format | ESLint + Prettier (config por defecto de create-next-app). |
| Observabilidad | Logs nativos Vercel + Supabase; `audit_log` como auditoría funcional; métricas Vercel Analytics. Sin APM externo en Fase 1. |

**Tecnologías deliberadamente excluidas:** Redis/cache externo (Postgres basta para este volumen), colas de mensajes (pg_cron + Edge Functions cubren lo asíncrono), ORM pesado (cliente tipado de Supabase + queries SQL parametrizadas), CMS (contenido legal es estático versionado en el repo).

---

## Arquitectura de Carpetas

Estructura del monolito (App Router, `src/` habilitado). Es organización, no código:

```
src/
├── app/
│   ├── (public)/                     # Shell público SIN auth
│   │   ├── inscribirse/              # Formulario multi-paso (M1)
│   │   ├── politica-de-tratamiento/  # Página legal estática
│   │   ├── aviso-de-privacidad/
│   │   └── habeas-data/              # Canal de derechos del titular
│   ├── (dashboard)/                  # Shell autenticado (coordinadores)
│   │   ├── bandeja/                  # M2: coordinador local
│   │   ├── supervision/              # M3: coordinador país/región
│   │   ├── consola/                  # M4: coordinador general / oficial datos
│   │   └── layout.tsx                # Guard de sesión + shell por rol
│   ├── api/
│   │   └── webhooks/                 # Solo endpoints públicos necesarios
│   ├── layout.tsx                    # Root layout (fuentes, metadatos, PWA)
│   └── globals.css
├── modules/                          # Lógica de negocio por módulo (API pública de cada uno)
│   ├── intake/                       # M1: creación de solicitudes públicas
│   ├── solicitudes/                  # Dominio central: estados, radicado, transiciones
│   ├── consentimientos/              # M5: reglas granulares adulto/menor/asentimiento
│   ├── bandeja/                      # M2: listado, filtros, acciones de gestión
│   ├── supervision/                  # M3: KPIs, alertas, reasignación, export
│   ├── consola/                      # M4: búsqueda titular, auditoría de logs
│   ├── auditoria/                    # M6: escritura/consulta de audit_log
│   ├── notificaciones/               # M7: composición y disparo de emails
│   └── territorial/                  # Catálogo país→ciudad→sede, asignación coordinadores
├── lib/
│   ├── dal/                          # DATA ACCESS LAYER: única puerta a Supabase
│   │   ├── client.ts                 # Cliente browser (anon key)
│   │   ├── server.ts                 # Cliente server (cookies de sesión)
│   │   └── admin.ts                  # Cliente service-role (SOLO server, tareas privilegiadas)
│   ├── validation/                   # Esquemas Zod compartidos cliente/servidor
│   ├── auth/                         # Helpers de sesión, rol, sedes asignadas
│   └── utils/                        # Fechas hábiles, formato radicado, etc.
├── components/
│   ├── ui/                           # Primitivos shadcn/ui
│   ├── forms/                        # Campos del formulario intake
│   └── shared/                       # Tabla, badges de estado, modal, toasts
└── proxy.ts                          # Ex-middleware.ts: guard sesión + rate limit
supabase/
├── migrations/                       # Esquema versionado
├── functions/                        # Edge Functions (notify-email, verify-turnstile, jobs SLA)
└── seed/                             # Catálogo territorial inicial
```

**Reglas de dependencia:** `app/` → `modules/` → `lib/dal/` → Supabase. Ningún componente importa `lib/dal/admin.ts` directamente; ningún módulo importa el interior de otro módulo.

---

## Módulos del Sistema

Mapeo 1:1 con los módulos de negocio de Business.md (M1–M7), más dos módulos de soporte transversal.

| Módulo técnico | Negocio | Responsabilidad | Límites | Depende de |
|---|---|---|---|---|
| **intake** | M1 | Formulario público multi-paso: selección territorial, branch adulto/menor, captación, consentimientos, verificación Turnstile, creación de solicitud con estado `nuevo` y radicado. | No conoce dashboards ni estados posteriores a `nuevo`. No accede a datos de otras solicitudes. | consentimientos, territorial, solicitudes, notificaciones |
| **solicitudes** | M5 (motor de reglas) + núcleo | Dominio central: entidad Solicitud, máquina de estados RN-06 (enforzada en DB y app), generación de radicado, notas de gestión, citas, subida de soportes. | Único propietario de las transiciones de estado. Los demás módulos consumen su API. | auditoria, territorial |
| **consentimientos** | M5 | Reglas de consentimiento por capas: obligatoriedad de datos generales, opcionalidad independiente de sensibles/imagen/testimonios, asentimiento 10–17 años, transferencia internacional (RN-02, RN-09). | Decide QUÉ consentimientos se exigen según edad; no toca estados ni bandejas. | — |
| **bandeja** | M2 | Vista del coordinador local: listado filtrado de su sede, detalle, acciones (contactado, cita, docs verificadas, completado, rechazado), upload de soportes. | Solo opera solicitudes visibles por RLS de su sede. Nunca renderiza valores de consentimientos sensibles (solo banderas, RN-07). | solicitudes, auditoria, territorial |
| **supervision** | M3 | Vista país/región: KPIs de conversión y SLA, alertas >48h, reasignación de solicitudes entre coordinadores del territorio, export CSV anonimizado (RN-10). | Agregaciones únicamente; sin acceso a PII nominal en exports. | solicitudes, territorial, auditoria |
| **consola** | M4 | Consola global/oficial de datos: búsqueda transversal de titulares, consulta de logs de acceso, verificación de completitud de consentimientos, atención Habeas Data. | Único módulo con lectura de valores sensibles (rol restringido). | solicitudes, auditoria, consentimientos |
| **auditoria** | M6 | Registro append-only de toda acción (create/read/update/state_change/upload) con usuario, rol, IP, user_agent, timestamp. Inmutabilidad garantizada por triggers DB. | Escritura invocada dentro de la transacción de cada operación; nadie actualiza ni borra. | — |
| **notificaciones** | M7 | Emails transaccionales vía Edge Functions + Resend: confirmación al interesado (radicado), aviso al coordinador de sede, recordatorios 24h/48h, escalamiento 72h. | Fire-and-forget con reintento; fallo de email NO bloquea la operación de negocio principal. | — |
| **territorial** | Soporte (RN-04) | Catálogo País → Ciudad → Sede, membresías usuario↔rol↔sede/programa/país (CRUD reservado a `coordinador_general`), selector de contexto activo (RN-P07), detección de sede sin coordinador (alerta). Alimenta selectores del intake y el TBAC. | Datos maestros de solo lectura para el resto de módulos. | — |
| **auth/identidad** | Soporte | Sesión de coordinadores (Supabase Auth), perfil, membresías, contexto activo, MFA opcional, guard de rutas. | No conoce solicitudes; expone "¿quién eres, con qué membresías y qué puedes ver?". | territorial |

---

## Flujo de Comunicación

### 1. Envío del formulario público (flujo crítico de captación)
```
Navegador (form multi-paso, RSC + Client Components)
  → proxy.ts (edge): rate-limit por IP + honeypot
  → Server Action crearSolicitud():
      1. Verifica token Turnstile contra API de Cloudflare (server-side)
      2. Valida payload completo con esquema Zod (mismo contrato del cliente)
      3. Recalcula edad y exige ramas RN-01/RN-02 (adulto vs menor+acudiente+asentimiento)
      4. Con cliente server (JWT anónimo o service-role restringido):
         INSERT solicitud (estado='nuevo') + INSERT consentimientos
         └─ TRIGGERS DB en la misma transacción:
             · valida máquina de estados y obligatorios
             · escribe audit_log (creación, IP, user_agent)
             · genera radicado DFP-YYYYMMDD-XXXX (secuencia)
      5. after(): dispara Edge Function notify-email (Resend)
         → confirmación al interesado + aviso a coordinadores de la sede
      6. Retorna radicado → pantalla de éxito
```

### 2. Gestión del coordinador (bandeja)
```
Coordinador → login Supabase Auth (JWT con rol y sedes)
  → proxy.ts valida sesión; layout del dashboard recarga rol desde DB
  → Server Component consulta vía DAL (cliente autenticado con SU JWT)
     → RLS filtra filas por sede_id/país automáticamente
  → Acciones = Server Actions que:
      re-validan sesión y rol (la página NO protege la acción)
      validan transición contra máquina de estados
      escriben cambio + nota/cita + audit_log en una transacción
      after(): notificaciones si aplican
```

### 3. Tareas asíncronas (SLA y recordatorios)
```
pg_cron (cada hora) → función SQL detecta solicitudes >48h sin contacto
  → inserta alerta + invoca Edge Function notify-email
  → Resend envía a coordinador local + país (+ general a las 72h)
```

### 4. Reglas transversales de comunicación
- **Nunca** se llama a Supabase desde componentes cliente para operaciones sensibles: todo pasa por Server Actions/DAL server.
- La clave `service_role` existe únicamente en: Edge Functions y procesos server privilegiados (jamás en bundle cliente).
- El cliente browser usa el cliente Supabase con `anon key` solo para operaciones cubiertas por RLS (p. ej., realtime opcional de bandeja en fases futuras).
- Storage: upload lo realiza el servidor (coordinador autenticado); el interesado público **no sube archivos** en Fase 1 (ver Supuestos).

---

## Dominio

Bounded contexts identificados (sin diseñar aún el esquema físico):

### Contexto: Captación (core)
- **Solicitud** *(aggregate root)*: el pre-registro completo. Posee estado, radicado, canal de captación, asistencia religiosa, y agrupa titular/acudiente/consentimientos. Toda acción de negocio ocurre dentro de este agregado.
- **Titular**: persona interesada. Se materializa como Adulto (datos propios) o Menor (con Acudiente obligatorio). Objeto de valor: **EdadCalculada** al momento del envío (RN-01 se evalúa contra la fecha de envío, no contra hoy).
- **Acudiente / RepresentanteLegal**: datos del responsable + parentesco + documento de custodia si es tutor no progenitor.
- **Consentimiento** *(entity granular)*: tipo (generales, salud, bienestar_emocional, diferenciales, imagen, testimonios, transferencia_internacional), otorgado sí/no, versión del texto legal, timestamp, IP. Cada tipo es **independiente e irrepetible por solicitud**.
- **AsentimientoMenor**: voluntad expresada por menor de 10–17 años (nombre + declaración), complementario a la firma del acudiente.
- **Radicado** *(value object)*: identificador único `DFP-YYYYMMDD-XXXX` generado por secuencia.
- **EstadoSolicitud** *(value object con máquina)*: `nuevo → contactado → cita_agendada → documentacion_verificada → completado`, con transición `rechazado` (motivo obligatorio) desde cualquier estado. Inmutable salvo transición válida.

### Contexto: Gestión de Admisiones
- **Cita**: fecha, hora, modalidad (presencial/virtual), lugar, observaciones.
- **NotaGestión**: registro libre asociado a contacto/seguimiento, con autor y timestamp.
- **SoporteDocumental**: archivo escaneado (registro civil, cédula, custodia, formatos firmados) vinculado a la solicitud, con tipo y quién lo subió.
- **MotivoRechazo**: catálogo cerrado (duplicado, fuera de rango de edad, no presenta docs, otro).

### Contexto: Territorial/Organizacional
- **País → Ciudad → Sede**: jerarquía de selección y de TBAC.
- **UsuarioCoordinador**: cuenta Auth con **membresías** (`memberships`: usuario + rol + sede/programa/país) y un **contexto activo** seleccionable por el usuario (RN-P07). Roles: `coordinador_general`, `coordinador_pais`, `coordinador_programa`, `tutor`, `oficial_datos`, `psicosocial`. Un usuario puede tener 0, 1 o varias membresías simultáneas; los permisos se evalúan siempre contra el contexto activo, nunca contra la unión de roles.
- **CanalCaptación** *(value object)*: lista cerrada + texto libre cuando "Otro".

### Contexto: Cumplimiento/Auditoría
- **AuditLog** *(append-only)*: acción, actor (usuario/rol o `publico`), solicitud afectada, campos afectados, IP, user_agent, timestamp. Sin UPDATE ni DELETE posibles.
- **VersiónTextoLegal**: cada checkbox referencia la versión exacta del texto mostrado (prueba de consentimiento exigible).

**Invariantes clave del dominio:** una solicitud pertenece a exactamente una sede; la edad determina la rama de forma irreversible tras el envío; los consentimientos opcionales nunca condicionan el envío; toda mutación deja huella inmutable.

---

## Seguridad

### Autenticación
- **Público**: sin cuentas, sin login. Identidad = datos del formulario + IP + timestamp registrados en audit_log.
- **Coordinadores**: Supabase Auth email/password; MFA opcional (recomendado/forzable para `coordinador_general` y `oficial_datos`). Sesión por cookies gestionadas server-side con `Secure` + `SameSite=Lax`; el flag `HttpOnly` no se activa por diseño porque `@supabase/ssr` (`createBrowserClient`) lee la cookie de sesión vía `document.cookie` (recomendación oficial de Supabase).

### Autorización (RBAC + TBAC sobre membresías)
El rol no es un campo del usuario: vive en la tabla `memberships` (usuario + rol + sede/programa/país) y las políticas RLS comparan `auth.uid()` contra las membresías y el **contexto activo** (`active_context`). Un usuario con varias membresías selecciona cuál está activa; los permisos se evalúan contra esa, no contra la unión de roles.

| Rol | Alcance de datos | Capacidades |
|---|---|---|
| `coordinador_general` | Global | Alta/baja/gestión de usuarios y membresías, consola global |
| `coordinador_pais` | Todas las sedes de su país | Vista agregada, reasignación en su territorio, exports anonimizados; gestión de usuarios **solo lectura** (supuesto S-A07-a) |
| `coordinador_programa` | Un programa en su sede | Gestión administrativa del programa; lectura de tutores de su programa |
| `tutor` (TUTOR_GRUPO) | Su grupo | Acompañamiento pedagógico; acceso a gestión de usuarios solo a sí mismo |
| `oficial_datos` | Global + logs + valores sensibles | Auditoría, Habeas Data, verificación de cumplimiento |
| `psicosocial` | Casos asignados | Creado como valor de catálogo en Fase 1; funcionalidad completa en Fase 3 (S-A05) |

- **RLS es la barrera primaria**: cada política compara `auth.uid()` contra tablas de asignación (usuario↔sede↔país). La aplicación añade una segunda capa (guard en Server Actions), pero el diseño asume que la app puede fallar: la DB no.
- **Re-chequeo obligatorio en cada Server Action**: la autenticación de página no protege la acción (prevención IDOR).

### Protección de datos sensibles (RN-07 por diseño)
- Los valores de consentimientos sensibles/imagen/testimonios se almacenan **separados** de la fila visible en bandeja; las consultas del coordinador local/país solo alcanzan una **bandera booleana agregada** ("autorizados: sí/no").
- El acceso a valores requiere rol `oficial_datos`/`coordinador_general`, política RLS específica y **cada lectura queda logueada** en audit_log (requisito CU-05).
- Minimización en listados: tablas muestran solo nombre, radicado, estado, fecha, sede.

### Auditoría inmutable (M6)
- Trigger `BEFORE UPDATE OR DELETE` sobre audit_log → `RAISE EXCEPTION`. Escritura solo vía trigger/función de BD invocada en la misma transacción de cada operación.
- Incluye acciones de **lectura** de datos sensibles (CU-05.1).

### Protección del formulario público
- Turnstile verificado server-side + honeypot + rate limit por IP en `proxy.ts` (ventana deslizante respaldada en tabla Postgres con purga por pg_cron) + validación Zod estricta en servidor.
- Headers de seguridad en Next.js: CSP restrictiva, HSTS, X-Frame-Options DENY, Referrer-Policy.

### Datos y secretos
- TLS extremo a extremo (Vercel + Supabase). Cifrado en reposo gestionado por Supabase.
- Secretos (`SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `TURNSTILE_SECRET`) solo en variables de entorno de servidor/Edge Functions. Jamás con prefijo `NEXT_PUBLIC_`.
- Storage privado: URLs firmadas con expiración corta (≤15 min), generadas server-side solo para el coordinador autorizado.
- Export CSV (M3): consultas de agregación que **estructuralmente** excluyen nombres/documentos/contactos/sensibles (RN-10) — la vista de export no selecciona esas columnas.
- Retención y supresión: la petición Habeas Data de supresión se ejecuta como borrado/anonimizado lógico registrado en audit_log, respetando deber legal de conservación (RN-08) — decisión final pendiente de abogado (ver Supuestos).

---

## Escalabilidad

Estrategia de crecimiento descrita (no implementada) por orden de disparo:

1. **Más solicitudes**: Postgres maneja holgadamente millones de filas con índices correctos. Paginación obligatoria en todas las bandejas (keyset/cursor, no OFFSET profundo).
2. **audit_log creciente**: particionado mensual por `created_at` cuando supere decenas de millones de filas; retención fría en Storage si se requiere.
3. **Más coordinadores/países**: el modelo RBAC+TBAC escala agregando filas de asignación; ningún cambio estructural.
4. **Más tráfico internacional**: Vercel edge network distribuye el frontend globalmente; Supabase read replicas (ofrecidas por el proveedor) para descargartelemetría/reportes si el dashboard país compite con escritura.
5. **Data residency por país (Fase 4)**: el diseño mantiene el territorio como dato de primera clase en cada fila, de modo que migrar una sede a otra instancia es un problema de datos, no de código.
6. **Multi-idioma (Fase 4)**: textos legales y UI ya aislados en capa de contenido/i18n-ready; activar enrutamiento por locale no requiere refactor.
7. **Extracción de módulos**: si algún módulo (p. ej., notificaciones o caracterización psicosocial futura) necesitara escalado independiente, los límites modulares permiten extraerlo a servicio propio sin reescribir el core.

---

## Performance

| Estrategia | Aplicación concreta |
|---|---|
| Server Components + streaming | Dashboards renderizados en servidor con `<Suspense>` por sección (KPIs cargan independientes del detalle). |
| Cache Components / PPR (Next 16) | Landing y páginas legales estáticas con shell instantáneo; dashboards permanecen dinámicos (datos por solicitud, sin caché de fila). |
| Turbopack | Builds y dev rápidos por defecto en Next 16; menor costo de iteración. |
| Paginación keyset | Todas las bandejas y logs; nunca cargar la sede completa. |
| Índices dirigidos | Consultas dominantes: solicitudes por sede+estado+fecha (bandeja), por país+periodo (KPIs), búsqueda por documento/radicado (consola). Definidos junto al esquema. |
| Optimistic UI | Transiciones de estado con `useOptimistic` + `revalidate`; el coordinador ve el cambio al instante. |
| `after()` para efectos secundarios | Emails y telemetría fuera del camino crítico de la respuesta. |
| Imágenes y fuentes | `next/image` para assets; `next/font` self-hosted; JS mínimo al cliente (solo pasos interactivos del formulario). |
| Agregaciones en DB | KPIs calculados con SQL indexado (vistas materializadas refrescadas por cron si crecen). |

Presupuesto orientativo: formulario público interactivo < 200 KB JS en cliente; TTFB dashboards < 500 ms en región primaria.

---

## Observabilidad

| Pilar | Implementación Fase 1 |
|---|---|
| **Logs de aplicación** | Vercel Runtime Logs (server actions, errores 5xx) + Supabase Logs (Postgres, Edge Functions, Auth). Correlación por `request-id` de Vercel. |
| **Auditoría funcional** | `audit_log` es la fuente de verdad de negocio: quién hizo qué, cuándo, desde dónde. Consultable desde la consola global (M4). |
| **Métricas de producto** | KPIs internos ya definidos por negocio (% contactados <48h, conversión por etapa) visibles en dashboard país — doble función: producto y salud operativa. |
| **Errores de cliente** | Error boundaries de Next.js + reporting básico a logs de servidor vía endpoint interno. (Sentry u otro APM: post-MVP si el volumen lo justifica.) |
| **Monitoreo de jobs** | pg_cron registra resultado de cada corrida (SLA scan, purgas); ausencia de corrida = alerta. |
| **Alertas** | Las propias alertas de negocio (48h/72h, sede sin coordinador) funcionan como alerting operativo hacia correos institucionales. Uptime externo (UptimeRobot o similar) sobre `/api/health` — endpoint mínimo que verifica DB. |
| **Tracing distribuido** | No en Fase 1: la cadena es corta (Vercel → Supabase → Resend) y los request-ids bastan. Se reconsidera al extraer módulos. |

---

## Application Shell

Dos shells diferenciados dentro del mismo App Router, con layouts raíz separados por grupo de rutas.

### Shell Público `(public)`
- **Layout**: header minimalista (logo DFP, título del programa, enlace "Política de tratamiento"), zona de contenido centrada max-width ~640px (legibilidad móvil), footer legal persistente (aviso de privacidad resumido, enlace política completa, canal Habeas Data, versión del aviso).
- **Flujo general**: Landing breve (qué es el programa, qué datos se piden, duración estimada) → botón "Inscribirme" → formulario multi-paso con **stepper visible** (1. Sede → 2. Datos → 3. Captación → 4. Consentimientos → 5. Confirmación). Cada paso valida antes de avanzar; el estado del wizard sobrevive recargas (persistencia local cifrada de borrador, sin PII en localStorage plano).
- **Componentes globales**: selector territorial encadenado (país→ciudad→sede), banner de sede sin coordinador ("te contactaremos en 72h"), diálogo de aviso de privacidad, pantalla de éxito con radicado destacado y "qué sigue".
- **Estados globales**: borrador del formulario (contexto del wizard); nada de sesión.
- **Navegación**: lineal guiada (sin menú libre); rutas legales accesibles desde footer.

### Shell Autenticado `(dashboard)`
- **Guard**: `proxy.ts` redirige a `/login` sin sesión; el layout del grupo recarga usuario+rol+sedes desde DB en cada navegación (no se confía en el JWT solo).
- **Layout**: sidebar izquierda contextual al rol + topbar (nombre de sede/país activo, usuario, MFA, logout) + breadcrumb + área de contenido.
  - `coordinador_local`: Bandeja (lista), Detalle de solicitud, Mi sede.
  - `coordinador_pais`: Supervisión (KPIs, alertas), Bandeja consolidada, Reasignación, Exportes.
  - `coordinador_general`: todo lo anterior + Consola Global (búsqueda titular, logs, verificación de cumplimiento).
  - `oficial_datos`: Consola Global con valores sensibles + gestión Habeas Data.
- **Zonas compartidas**: sistema de toasts (resultado de acciones), modal de detalle de solicitud (tabla→detalle sin perder filtros), command palette opcional (navegación rápida por radicado), empty/loading/error states estandarizados.
- **Estados globales**: sesión y perfil (contexto React), filtros de bandeja en URL (compartibles, back/forward correctos).
- **Navegación protegida**: además del guard de ruta, cada página/action verifica rol específico; intento de acceso no autorizado → página 403 informativa (nunca datos parciales).

### Convenciones transversales
- Español único Fase 1 (infra i18n preparada, no activa).
- Mobile-first en el shell público; desktop-first aceptable en dashboards (uso administrativo), responsive igualmente.
- Accesibilidad WCAG 2.1 AA como criterio de aceptación de componentes (labels, foco visible, contraste, navegación por teclado, aria en stepper y errores de campo).

---

## Decisiones Arquitectónicas (ADR)

| # | Decisión | Motivo | Ventajas | Desventajas / Mitigación |
|---|---|---|---|---|
| **ADR-01** | Monolito modular en Next.js 16 en lugar de microservicios/backends separados | MVP, equipo pequeño, un dominio, un proveedor de datos | Un deploy, tipos compartidos, velocidad de desarrollo | Extracción futura requiere disciplina de límites → reglas de dependencia por carpeta y revisión en PR |
| **ADR-02** | Supabase como BaaS único (DB+Auth+Storage+Functions+Cron) | Business.md lo declara dependencia crítica; RLS nativo imprescindible para RN-04/RN-07 | Menos piezas, seguridad integrada, CLI local, PITR | Vendor lock-in → esquema SQL estándar Postgres, sin extensiones propietarias en el core |
| **ADR-03** | RLS como barrera primaria de autorización; app-layer como segunda capa | Riesgo crítico de negocio: fuga de datos sensibles por error de permisos | La DB protege aunque la app falle; testeable con roles reales | Políticas complejas → suite de tests RLS obligatoria en CI contra Supabase local |
| **ADR-04** | Server Components + Server Actions como patrón por defecto (server-first) | Datos sensibles nunca deben llegar al cliente; menos superficie de ataque | Menos JS, validación única en servidor, UX optimista disponible | Curva de aprendizaje Next 16 (APIs async, `proxy.ts`) → guías internas y lint rules |
| **ADR-05** | `proxy.ts` (sucesor de middleware) para guard de sesión y rate limiting | Punto único de control edge antes de tocar datos | Bloqueo temprano de bots/exceso; redirects consistentes | Rate limit stateless en edge → contadores en Postgres con purga pg_cron; Vercel WAF como refuerzo |
| **ADR-06** | `audit_log` append-only con triggers de bloqueo UPDATE/DELETE en DB | M6 exige inmutabilidad absoluta; supuesto de negocio cita trigger PostgreSQL explícito | Inmutabilidad real, no de aplicación; escritura transaccional | Volumen creciente → particionado futuro; sin impacto Fase 1 |
| **ADR-07** | Máquina de estados RN-06 enforzada en DB (constraint/transición declarativa) Y en capa de aplicación | "Machine-enforced" según negocio; evita saltos/retrocesos por bug o llamada directa | Integridad garantizada incluso fuera de la app | Menor flexibilidad para casos excepcionales → cambios de estado excepcionales = migración consciente |
| **ADR-08** | Consentimientos sensibles almacenados separados de la fila visible; bandeja consume solo bandera booleana | RN-07 debe cumplirse por diseño, no por disciplina de UI | Imposible filtrar valores por error de query; lecturas sensibles logueables | Join adicional en consola global → aceptable (consulta poco frecuente) |
| **ADR-09** | Resend vía Edge Functions para todos los emails transaccionales | M7 exige emails; Supabase no envía correo arbitrario; API key no puede vivir en Next client | Aislamiento de secretos, reintentos centralizados, plantillas versionadas | Proveedor adicional → abstracción mínima `sendEmail()` para cambiar proveedor sin tocar módulos |
| **ADR-10** | Cloudflare Turnstile + honeypot + rate limit para el formulario público | MVP item 13; riesgo spam/bots medio-alto | Gratuito, invisible, accesible (sin puzzles) | Dependencia externa en flujo crítico → fallo de verificación = error controlado con reintento, no pérdida de datos |
| **ADR-11** | shadcn/ui + Tailwind 4 como sistema de UI | Accesibilidad Radix lista para WCAG AA; código en el repo (sin black-box) | Control total de textos legales y foco; consistencia | Mantenimiento de componentes propios → convenciones claras y primitivos estables |
| **ADR-12** | Zod como contrato único de validación compartido cliente/servidor | Business.md exige validación exhaustiva en ambos lados sin duplicación | Una sola fuente de verdad de reglas de campo; errores consistentes | Acoplamiento formulario↔servidor deseable aquí (mismo dominio) |
| **ADR-13** | Tests de RLS automatizados como gate de CI (bloqueante) | Mitigación del riesgo crítico "coordinador ve datos sensibles"; pregunta abierta #11 resuelta afirmativamente | Regresiones de seguridad detectadas pre-deploy | Costo de mantenimiento de fixtures → seeds mínimos por rol/sede reutilizables |
| **ADR-14** | Sin ORM; cliente tipado Supabase + SQL parametrizado/vistas | Simplicidad; RLS y triggers viven en SQL de todos modos | Menos capas, queries auditables, migraciones como fuente única | Sin abstracción de proveedor → aceptado (ADR-02 asume compromiso con Supabase) |
| **ADR-15** | Identidad con **membresías + contexto activo** (`memberships` + `active_context`) en lugar de un campo `role` único por usuario | Business.md RN-P07: multi-rol simultáneo con permisos evaluados contra el contexto activo | Permite multi-programa, delegación por momento y escalabilidad sin cambios estructurales; la autorización se evalúa por única membresía activa | Complejidad de RLS multi-contexto → funciones helper (`user_role()`, `ctx_*()`) y tests RLS bloqueantes (ADR-13) |

---

## Riesgos Técnicos

| Riesgo | Impacto | Prob. | Mitigación |
|---|---|---|---|
| **Error u omisión en políticas RLS expone datos sensibles** | Crítico | Media | ADR-03/08/13: separación física de sensibles, tests RLS bloqueantes en CI, auditoría semanal del Coordinador General, log de lecturas sensibles |
| **Dependencia única de Supabase (indisponibilidad = sistema caído)** | Alto | Baja | PITR activo, status page monitoreada, endpoint `/api/health`, plan de restore ensayado; RTO/RPO definidos con negocio |
| **Fuga de `service_role_key`** | Crítico | Baja | Solo en Edge Functions/server; rotación periódica; escaneo de secretos en CI; jamás en `NEXT_PUBLIC_*` |
| **Next.js 16 reciente: CVEs o breaking changes en minors** | Medio | Media | Pin ≥ 16.2.6 (parches de seguridad conocidos), `next upgrade` programado, changelog de seguridad en revisión de dependencias (Renovate/Dependabot) |
| **Entrega de emails (Resend) marcada como spam institucional** | Medio | Media | SPF/DKIM/DMARC configurados desde día 1, dominio de envío dedicado, plantillas simples, monitorización de bounces |
| **Cálculo de "48 horas hábiles" multi-país (festivos locales)** | Medio | Alta | Motor de días hábiles con calendario por país en `territorial`; festivos como datos maestros; SLA real medido en horas calendario como fallback conservador |
| **Contención en generación de radicado (secuencia global)** | Bajo | Baja | Secuencia nativa Postgres (concurrencia segura); formato con fecha + consecutivo; índice único |
| **Rate limiting en entorno serverless sin estado** | Medio | Media | Contador en tabla Postgres indexada por IP+ventana con purga pg_cron; Vercel WAF como primera línea |
| **Turnstile degrada conversión del formulario público** | Medio | Baja | Widget invisible, modo de fallo controlado, métrica de abandono por paso en analytics |
| **Backups: responsabilidad compartida mal entendida** | Alto | Media | PITR habilitado y verificado; export lógico semanal a bucket externo; runbook de restauración documentado (resuelve pregunta abierta #13) |
| **Scope creep hacia Fases 2-3 durante Fase 1** | Medio | Alta | Este documento fija frontera: módulos futuros se diseñan sobre el dominio actual, no dentro de él |

---

## Supuestos

Decisiones tomadas ante vacíos de Business.md (se documentan, no se ocultan). Las preguntas abiertas numeradas corresponden a la sección homónima de Business.md.

| # | Supuesto | Justificación | Afecta pregunta abierta |
|---|---|---|---|
| S-01 | **Radicado**: secuencia global de Postgres, formato `DFP-YYYYMMDD-XXXX`, sin reinicio anual (XXXX = consecutivo continuo con padding) | Concurrencia segura y unicidad trivial; reinicio anual añade complejidad sin valor demostrado | #4 |
| S-02 | **Catálogo de sedes**: mantenido en la propia plataforma (tablas territoriales) con carga inicial por seed/migración; edición CRUD básica reservada a `coordinador_general` en Fase 1 | Evita dependencia externa; el volumen de sedes es bajo y cambia poco | #2 |
| S-03 | **Adjuntos en formulario público: NO** en Fase 1. Soportes se suben exclusivamente en la cita presencial (coordinador autenticado) | Subida anónima = superficie de fuga de datos de menores; Business.md lo señala como riesgo. Fricción asumida y compensada por checklist en la cita | #5 |
| S-04 | **Documento duplicado**: se PERMITE el envío pero el sistema detecta coincidencia de tipo+número en solicitudes activas y marca alerta visual en bandeja + posible-duplicado en log | Bloquear en formulario público permite sabotaje (bloquear a terceros); deduplicación humana en cita es más segura | #6 |
| S-05 | **"Otra iglesia" y "Otro canal"**: select cerrado + opción "Otro (especificar)" con texto libre corto (≤120 chars) | Balance entre limpieza de datos para reportes y flexibilidad | #7 |
| S-06 | **Rol `psicosocial`**: se crea como **valor de rol asignable** en Fase 1 (catálogo + membresías) pero **sin lógica funcional ni pantallas propias**; se puebla y habilita en Fase 3 (S-A05 de Business.md) | Alineado con Business.md; difiere de la versión previa (rol inexistente) para no forzar re-migración del enum en Fase 3 | #8 |
| S-07 | **Retención**: sin purga automática en Fase 1; job de reporte de solicitudes estancadas >90 días para decisión humana del Oficial de Datos | La política de conservación requiere validación legal previa; automatizar un borrador sería arriesgado | #9 |
| S-08 | **WCAG 2.1 AA: sí, obligatorio** en Fase 1 (programa social con población vulnerable) | Costo marginal con shadcn/Radix; riesgo reputacional/legal alto de no cumplir | #12 |
| S-09 | **Backups**: PITR de Supabase activo + export lógico semanal automatizado a bucket externo; runbook de restore documentado antes de producción | Responsabilidad compartida explícita; barato frente al impacto | #13 |
| S-10 | **Dominio**: arquitectura agnóstica (sin cookies cross-domain, CORS cerrado al propio origen); funciona igual en subdominio dedicado o ruta | La decisión de branding no bloquea nada técnico en Fase 1 | #1 |
| S-11 | **SMTP/emails**: Resend con dominio verificado (SPF/DKIM/DMARC); plantillas HTML versionadas en repo sujetas a aprobación de comunicaciones | Necesario para M7; versionado da trazabilidad tipo "versión política" | #3 |
| S-12 | **Métricas de conversión objetivo**: sin umbrales oficiales en Fase 1; KPIs se miden y muestran, las alertas usan solo el umbral legal-operativo de 48h/72h | Los objetivos sanos requieren línea base real; inventarlos generaría alarmas falsas | #10 |
| S-13 | **Plan de respuesta a incidentes**: documento requerido antes de producción (gate de lanzamiento, no de desarrollo); la arquitectura ya provee logs y trazabilidad que exige | El plan es procedimental; el soporte técnico está listo desde el día 1 | #14 |
| S-14 | **Zona horaria de referencia**: timestamps en UTC en DB; presentación en zona de la sede; SLA calculado en UTC con corrección de días hábiles por país | Consistencia multi-país; evita ambigüedad de "medianoche" | — |
| S-15 | **PWA**: manifest + iconos + meta básicos; sin modo offline funcional en Fase 1 | Cumple "PWA responsive sí" sin invertir en sincronización offline que el negocio no priorizó | — |
| S-16 | **`coordinador_pais` no crea/edit usuarios**: la gestión de usuarios y membresías (alta, edición, desactivación) es CRUD reservado a `coordinador_general` (S-A07); `coordinador_pais` solo lee el listado de su país | Mínimo privilegio y evitar ambigüedad de delegación no definida por negocio; se relaja en Fase 3 si el negocio lo solicita | — |

---

*Documento generado como fuente de verdad técnica de la Fase 1. Próximas etapas: **Features** (skill `disenador-features`) → **FeatureFlow** → **Análisis Técnico** → **Specification** → **Development Plan**, todas sobre este Architecture.md.*
