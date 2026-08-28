# Catálogo de Features

> **Programa Social DFP — Fase 1: Registro e Intake de Estudiantes**
> Fuente de verdad funcional derivada de `specs/Business.md` (negocio) y `specs/Architecture.md` (arquitectura). Este documento define QUÉ debe hacer el sistema, dividido en Features independientes, priorizadas y ordenadas para implementación.

---

## Resumen

La aplicación se dividió en **18 Features agrupadas en 6 módulos**, siguiendo los módulos de negocio M1–M7 de Business.md y los módulos técnicos de Architecture.md:

1. **Plataforma y Núcleo** (F01–F04): esqueleto de la aplicación, identidad de coordinadores, datos maestros territoriales y trazabilidad inmutable. Son prerrequisitos de todo lo demás.
2. **Portal Público de Captación** (F05–F08): el formulario multi-paso público, descompuesto en sus cuatro capacidades: selección de sede, datos con ramificación por edad, consentimientos legales y envío validado con radicado.
3. **Gestión Local** (F09–F11): el ciclo completo del coordinador de sede: ver, gestionar estado/citas y cerrar con soportes documentales.
4. **Supervisión Territorial** (F12–F14): la vista agregada del coordinador de país: KPIs, alertas SLA, reasignación y reportes anonimizados.
5. **Consola Global** (F15–F16): las capacidades restringidas del Coordinador General y Oficial de Datos: búsqueda transversal, verificación de cumplimiento, auditoría y Habeas Data.
6. **Notificaciones** (F17): capa transaccional de correo y jobs de SLA que sostiene la regla de negocio más crítica (contacto ≤48h).

El criterio de división fue: cada Feature representa **una capacidad funcional completa y demostrable**, pequeña enough para pasar individualmente por el pipeline posterior (FeatureFlow → Análisis Técnico → Specification → Implementación), pero sin fragmentar pasos que comparten un mismo objetivo.

---

## Módulos

### Módulo: Plataforma y Núcleo

Capacidades transversales que no entregan valor de negocio visible por sí solas, pero que habilitan y protegen todo el sistema.

#### Feature 01: Application Shell y Estructura Base

- **Objetivo**: Establecer el esqueleto navegable de la aplicación: shells público y autenticado, navegación, guards de ruta, sistema de diseño accesible y configuración PWA básica.
- **Descripción**: Implementa los dos layouts raíz definidos en Architecture.md: el shell público (header minimalista, contenedor centrado móvil-primero, footer legal persistente) y el shell autenticado (sidebar contextual por rol, topbar con usuario, breadcrumbs). Incluye el guard de sesión en `proxy.ts`, páginas de error (403/404/500), componentes compartidos (toasts, modales, tablas, badges de estado), el design system shadcn/ui + Tailwind configurado con criterios WCAG 2.1 AA, el manifest PWA y las páginas legales estáticas (aviso de privacidad, política de tratamiento, canal Habeas Data informativo).
- **Valor para el negocio**: Base técnica que habilita todas las demás features; experiencia consistente, accesible y con presencia legal desde el primer despliegue.
- **Usuarios**: Todos (Interesado Público, Acudiente, Coordinadores).
- **Prioridad**: Alta
- **Complejidad**: Media
- **Riesgo**: Bajo
- **Dependencias**: Ninguna (primera feature del proyecto).
- **Alcance**:
  - *Incluye*: ambos layouts, navegación, guards de ruta, design system, estados compartidos (loading/empty/error), páginas legales estáticas, PWA manifest básico, páginas 403/404.
  - *No incluye*: lógica de negocio, formularios funcionales, datos reales, login operativo (F02), contenido dinámico.

#### Feature 02: Autenticación de Coordinadores

- **Objetivo**: Permitir a los coordinadores autenticarse de forma segura y establecer su identidad, rol y alcance territorial durante la sesión.
- **Descripción**: Login email/password sobre Supabase Auth con sesiones por cookies gestionadas server-side (Secure + SameSite=Lax; sin `HttpOnly` por la lectura vía `document.cookie` de `@supabase/ssr`), MFA opcional (recomendado para Coordinador General y Oficial de Datos), recuperación de contraseña, logout, perfil de usuario y establecimiento del **contexto activo** (membresías RN-P07) con recarga de rol+sedes asignadas en cada navegación del dashboard (sin confiar únicamente en el JWT). El público no tiene cuentas: esta feature es exclusiva del backoffice.
- **Valor para el negocio**: Puerta de acceso segura al backoffice; separación absoluta entre público anónimo y personal autorizado.
- **Usuarios**: Coordinador Local, Coordinador País/Regional, Coordinador General, Oficial de Datos.
- **Prioridad**: Alta
- **Complejidad**: Media
- **Riesgo**: Medio (misconfiguración de sesiones = acceso indebido)
- **Dependencias**: F01.
- **Alcance**:
  - *Incluye*: login/logout/recuperación, MFA opcional, gestión de sesión segura, perfil, protección de rutas del dashboard.
  - *No incluye*: alta self-service de coordinadores (el onboarding lo realiza el Coordinador General vía F03), cuentas para interesados/acudientes, permisos sobre datos (RLS, F03/F04).

#### Feature 03: Catálogo Territorial y Asignaciones TBAC

- **Objetivo**: Mantener la jerarquía País → Ciudad → Sede y las asignaciones coordinador↔sede↔país que alimentan el selector público y la autorización territorial (RN-04).
- **Descripción**: Administración del catálogo territorial (CRUD reservado al Coordinador General) y las **membresías** usuario↔rol↔sede/programa/país (RN-P07) que alimentan el selector público y la autorización territorial (RN-04), detección y alerta de sede sin coordinador asignado, carga inicial (seed) del catálogo y calendarios de días hábiles por país necesarios para el cálculo del SLA de 48h (RN-05). Es la fuente maestra de solo lectura para todos los demás módulos.
- **Valor para el negocio**: Habilita la asignación automática de solicitudes, la jerarquía de supervisión y el selector del formulario; responde "¿dónde hay demanda?" con datos limpios.
- **Usuarios**: Coordinador General (administración); resto de roles (consumo).
- **Prioridad**: Alta
- **Complejidad**: Media
- **Riesgo**: Medio (errores aquí propagan asignaciones incorrectas de solicitudes)
- **Dependencias**: F01, F02.
- **Alcance**:
  - *Incluye*: CRUD de país/ciudad/sede, membresías usuario↔rol↔sede/programa/país (estructura y RLS; el gestor de asignación se entrega en F18), alerta sede sin coordinador, seed inicial, días hábiles por país.
  - *No incluye*: autogestión por coordinadores locales, sincronización con APIs externas, geolocalización/mapas.

#### Feature 04: Trazabilidad Inmutable (Audit Log)

- **Objetivo**: Registrar de forma append-only toda acción sobre solicitudes (creación, lectura de datos sensibles, cambio de estado, notas, uploads) con actor, rol, IP, user_agent y timestamp.
- **Descripción**: Infraestructura de auditoría a nivel base de datos: tabla append-only con triggers que bloquean UPDATE/DELETE (RAISE EXCEPTION), mecanismo de escritura invocado dentro de la misma transacción de cada operación de negocio, y captura automática del contexto (usuario autenticado o "público", IP, user_agent). Las lecturas de datos sensibles también se registran (requisito CU-05). La interfaz de consulta de estos logs se entrega en F16.
- **Valor para el negocio**: Requisito legal central (Ley 1581): convierte el checkbox en consentimiento verificable y provee evidencia ante la SIC.
- **Usuarios**: Sistema (transversal); beneficiarios finales Coordinador General y Oficial de Datos.
- **Prioridad**: Alta
- **Complejidad**: Media
- **Riesgo**: Alto (un fallo aquí compromete el cumplimiento legal completo)
- **Dependencias**: F03 (define actores y territorio).
- **Alcance**:
  - *Incluye*: tabla+triggers+función de escritura transaccional, bloqueo total de mutación, registro de lecturas sensibles.
  - *No incluye*: interfaz de consulta (F16), políticas de retención/archivado histórico (post-MVP), exportación de logs.

#### Feature 18: Gestión de Usuarios y Membresías

- **Objetivo**: Administrar las cuentas del backoffice (coordinadores, tutores, oficial de datos, psicosocial) y sus **membresías** (rol + sede/programa/país) con contexto activo (RN-P07), gestión reservada al Coordinador General.
- **Descripción**: CRUD de usuarios del backoffice sobre Supabase Auth (invitación por email con expiración, alta, edición de perfil, desactivación lógica con revocación inmediata de acceso) y gestor de **membresías**: asignar, editar y revocar una combinación rol+sede/programa/país de forma independiente a la cuenta. Implementa el **selector de contexto activo** que el shell autenticado muestra cuando un usuario tiene más de una membresía activa (breadcrumb/indicador persistente de "rol+programa+sede activos"), alimentando la misma fuente de verdad rol+sedes que el layout recarga en cada navegación. El rol `psicosocial` existe solo como valor asignable (sin pantallas propias, Fase 3).
- **Valor para el negocio**: Modelo multi-rol del Business.md (RN-P07) sin reinterpretación; mínimo privilegio y trazabilidad completa de quién otorgó qué rol y cuándo.
- **Usuarios**: Coordinador General (administración); Coordinador País (solo lectura de su país); resto de roles (lectura de sí mismos).
- **Prioridad**: Alta
- **Complejidad**: Alta
- **Riesgo**: Alto (errores aquí escalan privilegios o revocan acceso indebidamente; mitigado con RLS por membresías + tests RLS bloqueantes)
- **Dependencias**: F01, F02, F03, F04.
- **Alcance**:
  - *Incluye*: invitación/alta/edición/desactivación de cuentas, gestor de membresías, selector de contexto activo, listado/detalle filtrable por rol/sede/programa/estado (respetando alcance por RLS), histórico de auditoría por usuario, supuestos S-16 (coord_pais solo lectura).
  - *No incluye*: autoregistro público, lógica funcional de `psicosocial` (Fase 3), notificaciones push/recordatorios (F17), jerarquía visual "quién gestiona a quién".

---

### Módulo: Portal Público de Captación

El formulario multi-paso público (módulo M1 + motor de reglas M5), dividido en sus cuatro capacidades encadenadas.

#### Feature 05: Selección Territorial en Formulario Público

- **Objetivo**: Permitir al interesado ubicar su sede DFP mediante selectores encadenados País → Ciudad → Sede.
- **Descripción**: Primer paso del formulario: selectores dependientes alimentados por el catálogo territorial (F03), con la opción "No encuentro mi ciudad — quiero que me contacten" que enruta la solicitud a la bandeja del Coordinador de País, y el aviso "tu contacto puede tardar hasta 72h" cuando la sede seleccionada no tiene coordinador activo.
- **Valor para el negocio**: Captura el dato crítico de demanda territorial y habilita la asignación automática por TBAC (RN-04).
- **Usuarios**: Interesado Público (Adulto), Acudiente/Representante Legal.
- **Prioridad**: Alta
- **Complejidad**: Baja
- **Riesgo**: Bajo
- **Dependencias**: F01, F03.
- **Alcance**:
  - *Incluye*: selectores encadenados, rama "otra ciudad", aviso de sede sin coordinador.
  - *No incluye*: datos personales, consentimientos, envío/persistencia (F06–F08).

#### Feature 06: Captura de Datos con Ramificación Adulto/Menor

- **Objetivo**: Capturar los datos de identificación del titular según su edad: flujo adulto (datos propios) o flujo menor (datos del menor + acudiente obligatorio + documento de custodia si el representante es tutor).
- **Descripción**: Paso de datos del formulario: cálculo de edad desde la fecha de nacimiento que determina irreversiblemente la rama (RN-01), campos según formatos legales F-HDB-001 (adulto) y F-HDB-002 (menor), datos del acudiente con parentesco (padre/madre/tutor), campo condicional de documento judicial de custodia para tutores no progenitores, y las preguntas de captación: canal (lista cerrada + "Otro especificar"), asistencia a DFP (sí/no/otra iglesia) y nombre de otra iglesia.
- **Valor para el negocio**: Estandariza la captación nacional/internacional con calidad de datos que evita re-trabajo en la cita presencial.
- **Usuarios**: Interesado Público (Adulto ≥18), Acudiente/Representante Legal.
- **Prioridad**: Alta
- **Complejidad**: Media
- **Riesgo**: Medio (reglas de edad y campos condicionales mal validados generan datos incompletos)
- **Dependencias**: F05.
- **Alcance**:
  - *Incluye*: ramificación por edad, campos adulto, campos menor+acudiente, custodia condicional, preguntas de captación, validación cliente.
  - *No incluye*: consentimientos (F07), envío y validación servidor definitiva (F08).

#### Feature 07: Consentimientos Granulares y Asentimiento del Menor

- **Objetivo**: Garantizar los consentimientos por capas conforme a Ley 1581 y C-748/11: datos generales obligatorios, datos sensibles/imagen/testimonios opcionales e independientes, asentimiento del menor 10–17 años y autorización expresa de transferencia internacional.
- **Descripción**: Paso de consentimientos del formulario: textos legales exactos y versionados, checkbox obligatorio de datos generales que bloquea el avance, tres checkboxes de datos sensibles (salud, bienestar emocional, diferenciales) independientes y no condicionantes con su texto legal facultativo, checkboxes independientes de imagen y testimonios, asentimiento del menor (nombre + declaración de voluntad) cuando la edad calculada está entre 10 y 17 años, y checkbox explícito de transferencia internacional (Art. 26) cuyo no-marcado se registra como restricción sin bloquear el envío (RN-02, RN-09).
- **Valor para el negocio**: Cumplimiento legal desde el origen del dato; cada consentimiento queda como prueba verificable con versión de texto, timestamp e IP.
- **Usuarios**: Interesado Público (Adulto), Acudiente/Representante Legal, Menor 10–17 años (asentimiento).
- **Prioridad**: Alta
- **Complejidad**: Media
- **Riesgo**: Alto (error legal = incumplimiento normativo)
- **Dependencias**: F06 (necesita la edad calculada).
- **Alcance**:
  - *Incluye*: todos los consentimientos RN-02/RN-09, asentimiento 10–17, versionado de textos legales, validación cliente de obligatorios.
  - *No incluye*: persistencia final (F08), visualización de banderas en dashboards (F09–F11), acceso a valores sensibles (F15).

#### Feature 08: Envío Validado y Generación de Radicado

- **Objetivo**: Procesar el envío del formulario con validación de servidor estricta, protección anti-bot, creación transaccional de la solicitud en estado "nuevo" con radicado único, y confirmación visual al interesado.
- **Descripción**: Cierre del formulario: verificación server-side del token Turnstile, rate limiting por IP y honeypot, revalidación completa del payload en el servidor con el mismo esquema del cliente (recalcula edad, exige ramas y consentimientos correspondientes), creación transaccional de solicitud + consentimientos con estado `nuevo` y radicado `DFP-YYYYMMDD-XXXX`, registro de auditoría de creación, y pantalla de éxito con radicado destacado y expectativa de contacto en 48h.
- **Valor para el negocio**: Convierte interés en solicitud gestionable; protege el embudo de captación contra spam y bots (riesgo medio-alto identificado en Business.md).
- **Usuarios**: Interesado Público, Acudiente/Representante Legal.
- **Prioridad**: Alta
- **Complejidad**: Alta
- **Riesgo**: Medio (falsos positivos anti-bot pierden interesados reales)
- **Dependencias**: F04, F05, F06, F07.
- **Alcance**:
  - *Incluye*: anti-bot completo, validación servidor, creación transaccional, generación de radicado, pantalla de éxito, auditoría de creación.
  - *No incluye*: envío de emails (F17), subida de archivos (excluida por diseño, ver Architecture.md S-03), gestión posterior de la solicitud.

---

### Módulo: Gestión Local

El ciclo completo del Coordinador de Sede (módulo M2).

#### Feature 09: Bandeja de Solicitudes del Coordinador Local

- **Objetivo**: Dar al coordinador local visibilidad y acceso a las solicitudes de su sede con filtros, ordenamiento y detalle completo.
- **Descripción**: Listado paginado y filtrable (estado, fecha, edad) de las solicitudes de su sede, obtenido vía RLS con el JWT del coordinador; detalle con todos los datos capturados y avisos legales; banderas booleanas de consentimientos sensibles ("autorizados: sí/no") sin exponer nunca los valores (RN-07); indicadores de SLA vencido y de posible duplicado por documento (S-04 de Architecture.md).
- **Valor para el negocio**: Elimina la dispersión papel/WhatsApp; permite priorizar la gestión por SLA y detectar duplicados antes de la cita.
- **Usuarios**: Coordinador Local.
- **Prioridad**: Alta
- **Complejidad**: Media
- **Riesgo**: Medio (depende de RLS correctamente configurado y testeado)
- **Dependencias**: F02, F03, F04, F08.
- **Alcance**:
  - *Incluye*: listado con filtros y paginación, detalle completo, banderas de sensibles, alertas de SLA/duplicado.
  - *No incluye*: acciones de cambio de estado (F10), subida de soportes (F11), vista multi-sede (F12).

#### Feature 10: Gestión de Estado, Notas y Citas

- **Objetivo**: Ejecutar el ciclo de contacto y seguimiento: marcar contactado con notas, agendar cita y rechazar con motivo, respetando estrictamente la máquina de estados.
- **Descripción**: Acciones sobre la solicitud desde el detalle: registrar contacto (fecha/hora + notas libres), agendar cita (fecha, hora, modalidad presencial/virtual, lugar, observaciones) y rechazar seleccionando motivo del catálogo cerrado (duplicado, fuera de rango de edad, no presenta documentos, otro). Toda transición se valida en aplicación y base de datos contra la máquina RN-06 (`nuevo → contactado → cita_agendada → …`, rechazo permitido desde cualquier estado, sin saltos ni retrocesos, sin borrado). Cada acción genera registro de auditoría con quien/cuándo/IP.
- **Valor para el negocio**: Materializa el seguimiento oportuno ≤48h y deja trazabilidad completa de la gestión.
- **Usuarios**: Coordinador Local.
- **Prioridad**: Alta
- **Complejidad**: Media
- **Riesgo**: Medio
- **Dependencias**: F09.
- **Alcance**:
  - *Incluye*: transiciones contactado/cita_agendada/rechazado, notas de gestión, cita con modalidad, auditoría de cada acción.
  - *No incluye*: verificación documental y completado (F11), reasignación (F13), notificaciones asociadas (F17 las consume).

#### Feature 11: Verificación Documental y Cierre de Solicitud

- **Objetivo**: Completar el ciclo presencial de la cita: subir soportes escaneados, marcar la documentación como verificada y cerrar la solicitud como completada.
- **Descripción**: Subida de escaneos a Storage privado (registro civil, cédula del acudiente, documento de custodia, formatos físicos firmados F-HDB-001 a F-HDB-005) clasificados por tipo; transición a `documentacion_verificada`; cierre en `completado` como estado final (la solicitud queda lista para Fase 2). Consulta de documentos mediante URLs firmadas de corta vida generadas server-side solo para el coordinador autorizado.
- **Valor para el negocio**: Cierra el ciclo MVP de admisiones; respalda la pérdida de soportes físicos (riesgo de negocio identificado) y produce el insumo de la Fase 2.
- **Usuarios**: Coordinador Local.
- **Prioridad**: Alta
- **Complejidad**: Media
- **Riesgo**: Medio (documentos de menores: manejo seguro obligatorio)
- **Dependencias**: F10.
- **Alcance**:
  - *Incluye*: upload privado por tipo de soporte, verificación documental, completado, consulta con URL firmada, auditoría.
  - *No incluye*: OCR/extracción de datos de documentos, firma digital avanzada, conversión de formatos.

---

### Módulo: Supervisión Territorial

La vista agregada del Coordinador de País/Región (módulo M3).

#### Feature 12: Dashboard País/Región con KPIs y Alertas SLA

- **Objetivo**: Dar al coordinador de país visibilidad consolidada multi-sede: KPIs de conversión, cumplimiento del SLA de contacto y alertas de solicitudes sin gestión.
- **Descripción**: Tablero agregado de su territorio: total de solicitudes por sede, % contactados <48h, % con cita, % completados, % vencidos; detección automática de solicitudes >48h sin contacto (que alimenta las notificaciones de F17, con escalamiento a 72h hacia el Coordinador General); vista exclusivamente agregada, sin datos personales nominales en los indicadores.
- **Valor para el negocio**: Detecta cuellos de botella por sede y garantiza el seguimiento oportuno a nivel territorial; insumo directo para planificar apertura de grupos/sedes.
- **Usuarios**: Coordinador País/Regional.
- **Prioridad**: Alta
- **Complejidad**: Media
- **Riesgo**: Bajo
- **Dependencias**: F03, F08.
- **Alcance**:
  - *Incluye*: KPIs por sede y periodo, alertas SLA 48h/72h, consolidado territorial.
  - *No incluye*: reasignación (F13), exportación (F14), valores de consentimientos sensibles, mapa geográfico.

#### Feature 13: Reasignación de Solicitudes

- **Objetivo**: Permitir al coordinador de país reasignar solicitudes entre coordinadores locales de su territorio ante sobrecarga o ausencia.
- **Descripción**: Cambio del coordinador responsable de una solicitud dentro del mismo territorio (país/región), con registro de auditoría del reasignador, motivo y notificación al nuevo responsable (vía F17). Los límites territoriales son estrictos: nadie reasigna fuera de su alcance.
- **Valor para el negocio**: Balanceo de carga operativa y continuidad del SLA cuando una sede se satura o queda sin coordinador.
- **Usuarios**: Coordinador País/Regional.
- **Prioridad**: Media
- **Complejidad**: Baja
- **Riesgo**: Bajo
- **Dependencias**: F12.
- **Alcance**:
  - *Incluye*: reasignación intra-territorio, auditoría con motivo, actualización de asignación efectiva.
  - *No incluye*: reasignación entre países, auto-balanceo automático, reasignación por coordinadores locales.

#### Feature 14: Exportación CSV Anonimizada

- **Objetivo**: Exportar reportes de captación por periodo/sede/canal sin ningún dato personal identificable.
- **Descripción**: Generación de archivos CSV desde vistas de agregación que estructuralmente excluyen nombres, documentos, contactos y datos sensibles nominales (RN-10): conteos por sede, rango de edad, sexo, canal de captación, asistencia DFP y porcentajes de consentimientos. Disponible en dashboards de país y general con filtros de periodo/sede/canal.
- **Valor para el negocio**: Reportes directivos seguros para toma de decisiones y para la dirección global, sin exposición de PII.
- **Usuarios**: Coordinador País/Regional, Coordinador General.
- **Prioridad**: Media
- **Complejidad**: Baja
- **Riesgo**: Medio (una fuga aquí violaría RN-10; mitigado por vistas sin columnas PII)
- **Dependencias**: F12.
- **Alcance**:
  - *Incluye*: export CSV agregado y anonimizado, filtros de periodo/sede/canal.
  - *No incluye*: exports con datos nominales, otros formatos (Excel/PDF), programación automática de envíos.

---

### Módulo: Consola Global

Capacidades restringidas del Coordinador General y Oficial de Datos (módulo M4).

#### Feature 15: Búsqueda Transversal y Verificación de Cumplimiento

- **Objetivo**: Permitir al Coordinador General y al Oficial de Datos buscar titulares en todo el sistema y verificar que las solicitudes completadas cuenten con documentación y consentimientos íntegros.
- **Descripción**: Búsqueda global por radicado, número de documento o nombre; ficha completa del titular incluyendo los valores de los consentimientos sensibles (acceso restringido a estos roles y **cada lectura registrada en auditoría**); panel de verificación de completitud: toda solicitud `completada` debe tener autorización firmada, registro civil (menores) y consentimientos granulares registrados; soporta la auditoría aleatoria periódica definida en el modelo operativo.
- **Valor para el negocio**: Supervisión global de calidad del dato y cumplimiento legal; evidencia lista para auditorías internas y externas.
- **Usuarios**: Coordinador General, Oficial de Datos.
- **Prioridad**: Media
- **Complejidad**: Media
- **Riesgo**: Alto (concentra acceso a datos sensibles; mitigado con logging obligatorio de lecturas)
- **Dependencias**: F02, F04, F11.
- **Alcance**:
  - *Incluye*: búsqueda global, ficha de titular con valores sensibles, verificación de completitud, logging de lecturas sensibles.
  - *No incluye*: edición masiva de datos, ejecución de supresión (F16), reportes analíticos avanzados (Fase 3).

#### Feature 16: Auditoría de Logs y Gestión Habeas Data

- **Objetivo**: Consultar los logs de auditoría del sistema y atender las peticiones de derechos del titular (conocer, actualizar, rectificar, suprimir, revocar) dentro de los plazos legales.
- **Descripción**: Interfaz de consulta del audit_log (quién, qué, cuándo, desde qué IP) con filtros por actor, solicitud, tipo de acción y fecha; flujo de atención Habeas Data: búsqueda del titular, exhibición de qué datos se retienen, registro de la petición recibida (canal email/físico) y de la respuesta, control de plazos legales (consulta 10 días hábiles, reclamo 15), y ejecución asistida de rectificación/supresión cuando no exista deber legal de conservación (RN-08), siempre dejando huella inmutable.
- **Valor para el negocio**: Respuesta legal oportuna a los titulares y capacidad de demostrar cumplimiento ante la SIC; cierra el ciclo de Habeas Data prometido en el formulario.
- **Usuarios**: Oficial de Datos, Coordinador General.
- **Prioridad**: Media
- **Complejidad**: Alta
- **Riesgo**: Alto (decisiones de supresión incorrectas tienen consecuencia legal)
- **Dependencias**: F04, F15.
- **Alcance**:
  - *Incluye*: consulta de logs con filtros, registro y seguimiento de peticiones, control de plazos, ejecución asistida de derechos con auditoría.
  - *No incluye*: portal self-service del titular (Fase 4), automatización completa de respuestas, notificaciones automáticas al titular (usa F17 cuando aplique).

---

### Módulo: Notificaciones

Capa transaccional de comunicación (módulo M7).

#### Feature 17: Emails Transaccionales y Recordatorios SLA

- **Objetivo**: Notificar automáticamente a los actores del proceso: confirmación al interesado con su radicado, aviso al coordinador de nueva solicitud, y recordatorios/escalamientos por SLA incumplido.
- **Descripción**: Envíos vía Edge Functions + Resend con plantillas HTML versionadas: confirmación al interesado (radicado + qué sigue), notificación a los coordinadores de la sede al crearse una solicitud, recordatorio a 24h, alerta a 48h (coordinador local + país), escalamiento a 72h (Coordinador General) y alerta de sede sin coordinador. La detección de vencimientos corre como job programado (pg_cron) leyendo directamente los datos; los envíos son fire-and-forget con reintentos y jamás bloquean la operación de negocio principal.
- **Valor para el negocio**: Ataca directamente el riesgo de mayor probabilidad/impacto del programa: "coordinadores no gestionan solicitudes en 48h" y "pérdida de interesados por falta de seguimiento".
- **Usuarios**: Sistema → Interesados, Acudientes, Coordinadores (todos los niveles).
- **Prioridad**: Alta
- **Complejidad**: Media
- **Riesgo**: Medio (deliverability: spam/institucional; mitigado con SPF/DKIM/DMARC desde el día 1)
- **Dependencias**: F03, F08.
- **Alcance**:
  - *Incluye*: plantillas versionadas, confirmación con radicado, notificación de nueva solicitud, jobs SLA 24h/48h/72h, alerta sede sin coordinador, reintentos.
  - *No incluye*: SMS/WhatsApp, notificaciones push, preferencias de usuario, marketing/newsletters.

---

## Dependencias Globales

```
F01 Application Shell
 └── F02 Autenticación
      └── F03 Catálogo Territorial ──────────────┐
           └── F04 Audit Log                      │
                ┌── F18 Gestión de Usuarios y     │
                │     Membresías                   │
                │                                 │
   ┌────────────┴────────────┐                    │
   ▼                         ▼                    │
F05 Selección Territorial    │                    │
   └── F06 Datos Adulto/Menor│                    │
        └── F07 Consentimientos                   │
             └── F08 Envío y Radicado ◄───────────┘
                  │
                  ├──► F09 Bandeja Local
                  │      └── F10 Estado/Notas/Citas
                  │             └── F11 Documental y Cierre
                  │                    └── F15 Búsqueda y Cumplimiento
                  │                           └── F16 Logs y Habeas Data
                  ├──► F17 Emails y SLA
                  └──► F12 Dashboard País
                         ├── F13 Reasignación
                         └── F14 Export CSV
```

**Reglas de dependencia clave:**

| Regla | Explicación |
|---|---|
| F01–F04 son prerrequisitos absolutos | Sin shell, identidad, territorio y auditoría no existe ninguna capacidad de negocio segura |
| El bloque F05–F08 es secuencial interno | Cada paso del formulario depende del anterior; F08 integra y persiste |
| F09 requiere F08 | No hay bandeja sin solicitudes creadas |
| F12 y F17 son independientes entre sí | Ambas consumen F08/F03; el dashboard muestra alertas, las notificaciones las entregan |
| F15–F16 van al final | Requieren datos reales acumulados y son las de mayor riesgo: conviene implementarlas con el sistema maduro |
| F04 cruza todo | Toda feature que mute datos debe integrarse con la escritura de auditoría desde su specification |
| F18 requiere F01–F04 | La gestión de usuarios y membresías necesita shell, sesión, catálogo territorial y auditoría operativos; habilita el multi-rol RN-P07 |

---

## Roadmap de Implementación

Orden recomendado considerando dependencias técnicas, valor temprano y mitigación progresiva de riesgo (no solo prioridad):

| Orden | Feature | Justificación de posición |
|---|---|---|
| 01 | F01 Application Shell | Base de todo; permite desplegar y validar infraestructura (Vercel, CI) desde el día 1 |
| 02 | F02 Autenticación | Habilita el backoffice y el modelo de roles |
| 03 | F03 Catálogo Territorial | Datos maestros que todo lo demás consume; habilita TBAC |
| 04 | F04 Audit Log | Debe existir ANTES de la primera mutación de negocio; retrofit de auditoría es costoso y riesgoso |
| 05 | F18 Gestión de Usuarios y Membresías | Requiere F01–F04; entrega el modelo multi-rol (RN-P07) que F02/F03 preparan y que el resto del sistema usa para autorizar |
| 06 | F05 Selección Territorial | Inicio del formulario público; primer valor visible para el negocio |
| 07 | F06 Datos Adulto/Menor | Continuidad natural del formulario |
| 08 | F07 Consentimientos | Requiere la edad de F06; núcleo legal del intake |
| 09 | F08 Envío y Radicado | Integra el formulario completo; primer flujo end-to-end demostrable |
| 10 | F09 Bandeja Local | Segundo flujo end-to-end: solicitud creada → visible por el coordinador correcto (prueba de fuego del RLS) |
| 11 | F10 Estado/Notas/Citas | Ciclo de gestión esencial |
| 12 | F11 Documental y Cierre | Completa el ciclo MVP de admisiones |
| 13 | F17 Emails y SLA | Activado con datos reales fluyendo; cierra el compromiso de contacto ≤48h |
| 14 | F12 Dashboard País | Requiere volumen de solicitudes para KPIs significativos |
| 15 | F13 Reasignación | Extensión operativa del dashboard |
| 16 | F14 Export CSV | Extensión de reporting del dashboard |
| 17 | F15 Búsqueda y Cumplimiento | Requiere historial acumulado; alto riesgo → con sistema maduro |
| 18 | F16 Logs y Habeas Data | Última pieza: consume auditoría y búsqueda; puede entrar en paralelo con validación legal |

**Hitos sugeridos:**
- **Hito 1** (Órdenes 01–05): Plataforma segura, administrable y con gestión de usuarios operativa.
- **Hito 2** (Órdenes 06–09): Embudo de captación público funcional.
- **Hito 3** (Órdenes 10–13): Ciclo completo de admisión cerrado → **candidato a lanzamiento piloto**.
- **Hito 4** (Órdenes 14–18): Supervisión, reporting y cumplimiento completo → **lanzamiento nacional/internacional**.

---

## MVP

**Todas las features F01–F17 son indispensables para el lanzamiento de Fase 1.** Business.md define 15 puntos MVP obligatorios y este catálogo los cubre uno a uno:

| Punto MVP (Business.md) | Feature(s) que lo cubren |
|---|---|
| 1. Formulario público multi-paso validado | F05–F08 |
| 2. Lógica adulto/menor (F-HDB-001/002) | F06 |
| 3. Consentimientos granulares con textos legales | F07 |
| 4. Asentimiento menor 10–17 | F07 |
| 5. API solicitudes (crear/listar/patch con RBAC+TBAC) | F08, F09, F10 |
| 6. Dashboard coordinador local | F09–F11 |
| 7. Dashboard coordinador país | F12–F14 |
| 8. Dashboard coordinador general | F15–F16 |
| 9. RLS por sede_id + rol | F03 (+ tests transversales) |
| 10. audit_log append-only con trigger | F04 |
| 11. Emails transaccionales | F17 |
| 12. Aviso privacidad, política, canal Habeas Data | F01 (páginas legales) + F16 |
| 13. Rate limiting + captcha | F08 |
| 14. Despliegue Vercel + Supabase | F01 (infraestructura) |
| 15. Auth solo coordinadores, público sin auth | F02 |
| 16. Multi-rol con contexto activo (RN-P07) | F02, F18 |

**Dentro del MVP, el orden de lanzamiento incremental sugerido** sigue los hitos del roadmap: el sistema puede salir a piloto con los Hitos 1–3 (captación + gestión local + emails) y completar supervisión/global en las semanas siguientes, siempre que F04 (auditoría) esté activa desde la primera solicitud real.

---

## Futuras Versiones

Features identificadas pero **explícitamente fuera de Fase 1** (referenciadas desde Business.md, no diseñadas aquí):

| Versión | Feature futura | Depende de |
|---|---|---|
| Fase 2 | Matrícula completa: ficha alumno, grupo, tutor, digitalización de firmas | MVP completado + equipo psicosocial |
| Fase 2 | E-learning: cursos, módulos, lecciones, asistencias, progreso | Matrícula |
| Fase 3 | Caracterización psicosocial (escalas Rosenberg, Schwarzer, RS-14) | Equipo psicosocial + ruta de derivación formal |
| Fase 3 | Dashboard analítico directivo (mapa, pirámide etaria, bienestar agregado) | Caracterización con datos |
| Fase 3 | Alerta silenciosa de vulneración + ruta de derivación | Protocolo psicosocial firmado |
| Fase 4 | Portal alumno/acudiente self-service (progreso, certificados, Habeas Data propio) | Cuentas alumno (Auth extendido) |
| Fase 4 | Multi-idioma (EN, PT, FR) | Demanda internacional real |
| Fase 4 | Instancias dedicadas por país (data residency) | Volumen + presupuesto |

**Extensiones técnicas post-MVP** (no bloquean lanzamiento): APM externo (Sentry), retención/archivado automático del audit_log, OCR de soportes, notificaciones WhatsApp/SMS, programación automática de reportes.

---

## Riesgos

Riesgos funcionales/técnicos por Feature (los transversales ya están detallados en Architecture.md):

| Feature | Riesgo principal | Mitigación |
|---|---|---|
| F01 | Inconsistencia visual/accesibilidad entre shells | Design system único + checklist WCAG en revisión |
| F02 | Sesiones mal gestionadas exponen backoffice | Cookies httpOnly server-side + tests de sesión |
| F03 | Catálogo erróneo asigna solicitudes a sede equivocada | Validaciones de integridad + flujo de corrección auditado |
| F04 | Fallo silencioso en escritura de auditoría | Escritura transaccional (falla la operación, no el log) + monitoreo del trigger |
| F18 | Escalada de privilegios o revocación indebida por error | RLS por membresías (no por JWT), min. privilegio por contexto activo, mutaciones SOLO vía funciones SECURITY DEFINER que validan al actor, tests RLS bloqueantes |
| F05 | Sede mal seleccionada por UX confusa | Confirmación visual de sede elegida en pasos siguientes |
| F06 | Edad mal calculada activa rama incorrecta | Cálculo server-side definitivo en F08 + tests de frontera (17/18 años) |
| F07 | Texto legal desactualizado o checkbox condicionante | Versionado de textos + revisión jurídica como gate + tests de independencia |
| F08 | Anti-bot bloquea usuarios reales / spam pasa | Tuning de umbrales + honeypot + métricas de abandono |
| F09 | RLS defectuoso expone solicitudes de otras sedes | Tests RLS automatizados bloqueantes en CI (ADR-13) |
| F10 | Transición ilegal por bug | Máquina de estados también en DB (ADR-07) |
| F11 | Fuga de documentos de menores | Bucket privado + URLs firmadas cortas + auditoría de descargas |
| F12 | KPIs engañosos por datos incompletos | Definición formal de cada métrica en su specification |
| F13 | Reasignación fuera de territorio | Validación de alcance en app + RLS |
| F14 | PII filtrada en CSV | Vistas de export sin columnas personales (estructural, no convención) |
| F15 | Lectura de sensibles sin trazabilidad | Logging obligatorio de cada lectura (requisito CU-05) |
| F16 | Supresión indebida con deber legal vigente | Flujo asistido con checklist legal + aprobación Oficial de Datos |
| F17 | Emails en spam retrasan gestión crítica | SPF/DKIM/DMARC + monitorización de bounces + fallback al dashboard |

---

## Observaciones

1. **La auditoría (F04) es el punto de no retorno**: debe estar operativa antes de que exista la primera solicitud real. Su specification debe preceder a las de F05–F08 en detalle técnico.
2. **Los tests de RLS son transversales**, no una feature: cada feature que lee/escribe solicitudes (F08–F16) debe incluir sus casos de test de permisos en la specification, y el CI los ejecuta como gate bloqueante (ADR-13 de Architecture.md).
3. **Preguntas abiertas de Business.md resueltas como supuestos** en Architecture.md (S-01 a S-15): radicado secuencial global, sin adjuntos públicos, duplicados permitidos con alerta, sin rol psicosocial, WCAG AA obligatorio, etc. Las specifications deben heredar esos supuestos, no reinterpretarlos.
4. **Validación jurídica como gate externo**: los textos legales de F07 y el flujo de supresión de F16 requieren convalidación del abogado titulado antes de producción (dependencia crítica declarada en Business.md).
5. **Cada Feature está lista para iniciar su FeatureFlow individual** con la skill `disenador-flujo-feature`, usando Business.md + Architecture.md + la entrada de este catálogo como entradas. Se recomienda comenzar por F01 (Application Shell) por ser la raíz del grafo de dependencias.
6. **Ninguna feature de Fase 2–4 fue inflada en el catálogo actual**: donde el negocio menciona capacidades futuras, este documento solo referencia la dependencia para no comprometer diseño prematuro.

---

*Documento generado como fuente de verdad funcional de la Fase 1. Próxima etapa: diseñar el flujo funcional de UNA feature (se recomienda **F01 – Application Shell**) usando la skill `disenador-flujo-feature`.*
