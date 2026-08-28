# Feature: Application Shell y Estructura Base (F01)

> **Programa Social DFP — Fase 1**
> Fuente de verdad funcional de la Feature F01. Derivada de `specs/Business.md`, `specs/Architecture.md` y `specs/Features.md`. Este documento describe exclusivamente el comportamiento esperado; las decisiones técnicas (APIs, base de datos, componentes) se definen en la Specification posterior.

---

## Resumen

**Objetivo**: Establecer el esqueleto navegable de toda la aplicación: los dos shells (público y autenticado), la navegación entre secciones, el control de acceso a rutas, el sistema de diseño con su regla de color obligatoria, los estados transversales estandarizados y la presencia legal permanente.

**Problema que resuelve**: Sin un shell definido, cada feature posterior inventaría su propia navegación, sus propios permisos de entrada y su propio aspecto visual, produciendo una aplicación inconsistente, insegura y difícil de mantener. Además, el programa necesita desde el primer día una presencia legal visible (Ley 1581) y un control estricto de quién puede ver el backoffice.

**Valor para el usuario**:
- El interesado público encuentra siempre la información legal y un camino claro hacia la inscripción, sin fricción ni cuentas.
- El coordinador entra a un espacio de trabajo que le muestra únicamente lo que le corresponde por rol y territorio, sabiendo en todo momento dónde está y qué puede hacer.

**Valor para el negocio**: Base técnica y visual que habilita las 16 features restantes; cumplimiento legal visible desde el primer despliegue; protección del backoffice contra accesos indebidos; imagen institucional seria y coherente con la marca DFP.

---

## Alcance

### Incluye
1. **Shell público**: header minimalista (logo DFP, título del programa, enlace a política), zona de contenido centrada optimizada para móvil, footer legal persistente.
2. **Shell autenticado (dashboard)**: sidebar contextual al rol, topbar (contexto territorial activo, usuario identificado, cierre de sesión), breadcrumb, área de contenido.
3. **Guard de navegación**: validación de sesión en cada acceso a rutas protegidas, con redirección a identificación preservando el destino original.
4. **Páginas de estado globales**: 403 (sin permiso), 404 (no encontrada), 500 (error interno), además de los patrones estándar de cargando/vacía/error para cualquier vista.
5. **Sistema de diseño**: componentes base (botones, campos, tablas, modales, toasts, badges de estado) bajo la regla de color obligatoria de este documento y criterios de accesibilidad WCAG 2.1 AA.
6. **Páginas legales estáticas**: aviso de privacidad, política de tratamiento de datos completa, canal Habeas Data informativo — cada una con versión/fecha visible.
7. **PWA básica**: manifest e iconos que permiten instalar la aplicación; sin funcionalidad offline crítica.
8. **Convenciones transversales**: español único, tema claro único, comportamiento responsive, patrones de foco y teclado.

### No incluye
- La identificación/login en sí misma (es F02): este shell define el guard y las redirecciones, no el formulario de acceso.
- Cualquier lógica de negocio: formularios de inscripción (F05–F08), bandejas (F09–F11), dashboards con datos (F12–F16), notificaciones (F17).
- Modo oscuro, multi-idioma activo, funcionalidad offline, notificaciones push.
- Contenido dinámico en páginas legales (son documentos estáticos versionados).

---

## Actores

| Actor | Responsabilidades | Permisos | Acciones posibles |
|---|---|---|---|
| **Visitante Anónimo** (interesado o acudiente potencial) | Navegar la información pública y llegar al formulario | Solo shell público y páginas legales; jamás ve el dashboard | Ver landing, leer páginas legales, iniciar inscripción, intentar rutas (recibe redirección) |
| **Coordinador Local** | Gestionar solicitudes de su sede | Secciones: Bandeja, Mi sede | Navegar su área, cerrar sesión, ver su contexto territorial |
| **Coordinador País/Regional** | Supervisar sedes de su país | Secciones: Supervisión, Bandeja consolidada, Reasignación, Exportes | Ídem Coordinador Local sobre su alcance |
| **Coordinador General** | Dirección global | Todas las secciones anteriores + Consola Global | Ídem, más acceso global |
| **Oficial de Datos** | Cumplimiento y Habeas Data | Consola Global (con valores sensibles) + gestión de derechos | Ídem Coordinador General en su ámbito |
| **Sistema** (guard y sesión) | Validar identidad en cada navegación protegida, resolver rol efectivo, dirigir redirecciones | Ejecuta automáticamente; sin intervención humana | Permitir, redirigir a identificación, bloquear con 403, expirar sesión |

---

## Flujo Principal

### FP-1: Recorrido público (visitante anónimo)

1. El visitante accede a la dirección raíz del sitio desde cualquier dispositivo.
2. Si la conexión no es segura, el sistema lo traslada automáticamente a la versión segura.
3. El sistema renderiza el **shell público**: header minimalista (logo DFP, título del programa, enlace "Política de tratamiento"), zona de contenido centrada con ancho legible, footer legal persistente.
4. El visitante lee la información introductoria del programa: qué es, qué datos se piden, duración estimada del registro.
5. En cualquier momento puede abrir desde el footer: aviso de privacidad resumido, política completa, canal Habeas Data — cada página muestra su versión y fecha.
6. El visitante pulsa el llamado principal "Inscribirme", que lo conduce al punto de partida del formulario (desarrollo del formulario fuera del alcance de F01).
7. Alternativamente puede navegar libremente entre páginas públicas; ninguna acción le exige cuenta ni identificación.
8. Si intenta manualmente una ruta del backoffice, se activa FA-1 (redirección a identificación).

### FP-2: Recorrido autenticado (coordinador con sesión válida)

1. El coordinador con sesión vigente accede a una ruta del dashboard (por ejemplo, su bandeja).
2. El **guard de navegación** intercepta el acceso y valida la existencia y vigencia de la sesión.
3. El sistema **recarga la identidad autoritativa**: usuario, rol(es) y sedes/países asignados, directamente de la fuente de verdad — nunca se confía solo en lo que dice el token.
4. El sistema resuelve el **rol efectivo** para la ruta solicitada y verifica que el rol tenga permitido verla.
5. El sistema renderiza el **shell autenticado**: sidebar con las secciones correspondientes a ese rol, topbar con el contexto territorial activo, nombre del usuario y cierre de sesión, y breadcrumb de ubicación.
6. El contenido solicitado se carga dentro del área de contenido mostrando primero su estado de carga y luego la información.
7. Cada navegación interna posterior repite los pasos 2–4: la validez anterior no se hereda entre navegaciones.
8. El coordinador trabaja dentro de su área; el shell permanece estable (sidebar y topbar fijos) mientras el contenido cambia.

---

## Flujos Alternativos

| # | Escenario | Comportamiento |
|---|---|---|
| **FA-1** | Anónimo intenta ruta protegida | El guard redirige a la pantalla de identificación mostrando mensaje neutro ("Necesitas identificarte para continuar") y **preservando el destino original**; tras identificarse con éxito (F02), aterriza en dicho destino. Si el destino ya no existe, aterriza en el inicio del dashboard. |
| **FA-2** | Sesión expirada durante el uso | En la siguiente navegación el guard detecta la expiración, informa con mensaje claro ("Tu sesión finalizó por seguridad") y redirige a identificación. No se pierde nada del contenido público. |
| **FA-3** | Rol insuficiente para la ruta | Página **403** con explicación comprensible ("No tienes acceso a esta sección"), jamás datos parciales del recurso, y acciones de salida: ir a su área principal o cerrar sesión. |
| **FA-4** | Coordinador autenticado sin sedes asignadas | El shell carga correctamente pero muestra estado **"Sin asignaciones territoriales"**: explica que un administrador debe asignarle sede/país, ofrece solicitar acceso; todas las operaciones quedan deshabilitadas. |
| **FA-5** | Cierre de sesión | Confirmación breve → destrucción de sesión → retorno al shell público. Las vistas protegidas no deben poder restaurarse con atrás/adelante del navegador. |
| **FA-6** | Ruta inexistente | Página **404** amigable con salidas claras: inicio público (si anónimo) o área principal (si autenticado). |
| **FA-7** | Error interno del sistema | Página **500** que disculpa, evita jerga técnica, no expone detalles internos, y ofrece reintentar o volver. |
| **FA-8** | Usuario con varios roles o varias sedes | El sidebar muestra la unión de secciones de todos sus roles; si hay múltiples territorios, el topbar permite cambiar el contexto territorial activo y el contenido se ajusta a ese contexto. |

---

## Casos de Uso

### CU-01: Consultar información legal como anónimo
- **Objetivo**: Conocer derechos y tratamiento de datos antes de inscribirse.
- **Actor**: Visitante Anónimo.
- **Precondiciones**: Ninguna.
- **Pasos**: 1) Llega a cualquier página pública. 2) Abre el footer legal. 3) Lee aviso resumido, política completa o canal Habeas Data. 4) Regresa a donde estaba.
- **Resultado esperado**: Información legal completa, con versión y fecha visibles, sin haber abandonado el contexto de navegación.

### CU-02: Iniciar la inscripción desde cero
- **Objetivo**: Llegar al formulario de pre-registro.
- **Actor**: Visitante Anónimo.
- **Precondiciones**: Estar en el shell público.
- **Pasos**: 1) Accede a la raíz. 2) Lee la introducción. 3) Pulsa "Inscribirme".
- **Resultado esperado**: Aterriza en el paso 1 del formulario (F05). El shell público permanece como contenedor.

### CU-03: Entrar al dashboard con sesión activa
- **Objetivo**: Trabajar en el área propia del rol.
- **Actor**: Cualquier coordinador.
- **Precondiciones**: Sesión vigente.
- **Pasos**: 1) Accede a una ruta de su área. 2) El guard valida y recarga identidad. 3) Ve el shell con su sidebar contextual y su contenido.
- **Resultado esperado**: Vista operativa correcta, sin pasos extra.

### CU-04: Intentar entrar al dashboard sin sesión
- **Objetivo**: (del sistema) Proteger el backoffice.
- **Actor**: Visitante Anónimo (intenta) / Sistema (actúa).
- **Precondiciones**: Sin sesión; ruta protegida solicitada.
- **Pasos**: 1) Solicita ruta protegida. 2) Guard detecta ausencia de sesión. 3) Redirección a identificación con destino preservado.
- **Resultado esperado**: Nunca se renderiza contenido protegido; tras identificarse llega a su destino.

### CU-05: Intentar acceder a sección de otro rol
- **Objetivo**: (del sistema) Aplicar RBAC en la capa de navegación.
- **Actor**: Coordinador Local (intenta ver Consola Global).
- **Precondiciones**: Sesión válida; rol sin permiso para la ruta.
- **Pasos**: 1) Solicita la ruta (tecleándola o por enlace). 2) Guard valida sesión ✓ y rol ✗. 3) Muestra 403.
- **Resultado esperado**: 403 sin datos parciales, con salidas claras.

### CU-06: Cerrar sesión
- **Objetivo**: Terminar la sesión de forma segura.
- **Actor**: Cualquier coordinador.
- **Precondiciones**: Sesión activa.
- **Pasos**: 1) Pulsa "Cerrar sesión" en la topbar. 2) Confirma. 3) Sistema destruye sesión y regresa al shell público.
- **Resultado esperado**: Sesión terminada; atrás/adelante no restauran vistas protegidas.

### CU-07: Recuperarse de un enlace roto
- **Objetivo**: Continuar la navegación tras un 404.
- **Actor**: Cualquiera.
- **Precondiciones**: Ruta solicitada no existe.
- **Pasos**: 1) Abre enlace inválido. 2) Ve 404 con explicación. 3) Usa las salidas ofrecidas.
- **Resultado esperado**: Recuperación en un clic, sin callejón sin salida.

### CU-08: Usar la aplicación instalada (PWA)
- **Objetivo**: Acceder desde el ícono instalado en el dispositivo.
- **Actor**: Visitante o coordinador.
- **Precondiciones**: Había instalado la app.
- **Pasos**: 1) Abre la app instalada. 2) El sistema carga el shell correspondiente a su estado de sesión.
- **Resultado esperado**: Misma experiencia que el navegador; si la sesión murió, aplica FA-1/FA-2 normalmente.

---

## Estados

### Estado de sesión (global)
```
ANÓNIMO ──(identificación exitosa, F02)──► AUTENTICADO
AUTENTICADO ──(cierre de sesión)──► ANÓNIMO
AUTENTICADO ──(expiración o invalidación)──► ANÓNIMO (con mensaje)
```

### Validez de la sesión
| Estado | Significado | Transición |
|---|---|---|
| VÁLIDA | Sesión vigente y usuario activo | → EXPIRADA cuando agota su tiempo de vida; → INVÁLIDA si el usuario es desactivado/eliminado o el token resulta corrupto |
| EXPIRADA | Tiempo de vida agotado | → ANÓNIMO con mensaje en la siguiente navegación |
| INVÁLIDA | Token corrupto o usuario ya no activo | → ANÓNIMO tratada igual que expirada; jamás se concede acceso |

### Contexto de rol resuelto (por navegación)
| Estado | Significado |
|---|---|
| ROL_VÁLIDO_PARA_RUTA | El rol efectivo tiene permiso: se renderiza el contenido |
| ROL_INSUFICIENTE | Sesión válida pero sin permiso: 403 |
| SIN_ASIGNACIONES | Autenticado pero sin sede/país asignado: modo limitado (FA-4) |

### Estado de vista (transversal a toda pantalla)
```
CARGANDO ──► CONTENIDO
CARGANDO ──► VACÍA      (sin datos que mostrar)
CARGANDO ──► ERROR      (con reintento)
```
Toda vista del sistema debe expresarse con estos cuatro patrones estandarizados.

---

## Reglas de Negocio

| # | Regla |
|---|---|
| RN-F01-01 | **Guard universal**: toda ruta del dashboard valida sesión en cada navegación. La validez comprobada en una navegación no se hereda a la siguiente. |
| RN-F01-02 | **Identidad autoritativa**: el rol y las asignaciones territoriales se recargan de la fuente de verdad en cada navegación del dashboard. El token de sesión es solo transporte, nunca fuente de permisos. |
| RN-F01-03 | Un token aparentemente válido perteneciente a un usuario desactivado o eliminado se trata como sesión inválida: acceso denegado con mensaje neutro. |
| RN-F01-04 | El shell público **jamás revela la existencia ni estructura del backoffice**: ningún enlace, ningún texto de error que filtre rutas internas. |
| RN-F01-05 | Una respuesta 403 **nunca muestra datos parciales** del recurso denegado: solo explicación y salidas. |
| RN-F01-06 | El **footer legal persiste en el 100% de las páginas públicas**: aviso resumido, enlace a política completa, canal Habeas Data y versión/fecha del documento. |
| RN-F01-07 | El sidebar muestra solo secciones del rol efectivo. Ocultar opciones **no es** la medida de seguridad: la seguridad real reside en el guard y en los permisos de cada feature; ocultar es solo claridad. |
| RN-F01-08 | Toda redirección a identificación **preserva el destino original** para retornar tras el éxito; si el destino dejó de existir, se va al inicio del dashboard. |
| RN-F01-09 | Tras el cierre de sesión, las vistas protegidas **no son restaurables** mediante atrás/adelante del navegador ni desde caché. |
| RN-F01-10 | Español único en toda la interfaz; la estructura interna debe permitir añadir idiomas futuros sin rediseño. |
| RN-F01-11 | **Accesibilidad WCAG 2.1 AA obligatoria** en ambos shells: contraste, foco visible, etiquetas, operación completa por teclado, compatibilidad con lectores de pantalla. |
| RN-F01-12 | Shell público diseñado **móvil primero** (usable desde 320px); dashboards responsive con prioridad escritorio. |
| RN-F01-13 | Los estados de vista usan **exclusivamente** los cuatro patrones estandarizados (CARGANDO/CONTENIDO/VACÍA/ERROR); prohibido inventar spinners o mensajes ad-hoc por feature. |
| RN-F01-14 | Datos capturados por formularios nunca persisten en el dispositivo del usuario sin protección adecuada; el shell provee el mecanismo seguro y prohíbe almacenamiento plano de datos personales. |
| RN-F01-15 | El **Sistema Visual y Reglas de Color** (sección siguiente) es norma vinculante para toda feature; ninguna specification puede introducir colores fuera de él. |

---

## Entradas

| Entrada | Origen | Uso |
|---|---|---|
| URL solicitada (ruta y parámetros) | Navegador del usuario | Resolver qué shell y contenido mostrar; preservar destino en redirecciones |
| Credencial de sesión (si existe) | Dispositivo del usuario | Guard: validar existencia y vigencia |
| Identidad autoritativa (rol, sedes/países) | Fuente de verdad interna | Resolver rol efectivo y construir sidebar/topbar |
| Interacciones del usuario | Clics/taps/teclado | Navegación, cambio de contexto territorial, cierre de sesión |
| Evento de expiración de sesión | Sistema | Activar FA-2 en la siguiente oportunidad |

---

## Salidas

| Salida | Destinatario | Descripción |
|---|---|---|
| Vista renderizada en shell correspondiente | Usuario | Contenido solicitado dentro del layout correcto |
| Redirección a identificación con retorno | Usuario anónimo/expirado | Mensaje neutro + destino preservado |
| Página 403 / 404 / 500 | Usuario | Explicación comprensible + salidas, sin detalles técnicos |
| Contexto de sesión resuelto | Features hijas (F02–F17) | Quién es el usuario, rol efectivo, territorio activo — disponible para todo el contenido |
| Mensajes transversales (toasts) | Usuario | Resultado de eventos globales (sesión finalizada, error de carga, etc.) |
| Manifest instalable | Dispositivo del usuario | Permite instalar la app como PWA |

---

## Eventos

| # | Evento | Tipo | Consecuencia |
|---|---|---|---|
| EV-01 | Usuario llega al sitio | Usuario | Renderiza shell público (FP-1) |
| EV-02 | Usuario solicita ruta protegida | Usuario | Guard valida sesión (EV-03) |
| EV-03 | Sistema valida sesión | Sistema | Permite, redirige a identificación o bloquea con 403 |
| EV-04 | Sistema recarga identidad/rol/asignaciones | Sistema | Construye navegación contextual; detecta SIN_ASIGNACIONES |
| EV-05 | Sistema detecta sesión expirada/inválida | Sistema | FA-2: mensaje + redirección |
| EV-06 | Usuario cierra sesión | Usuario | FA-5: destrucción de sesión + retorno público |
| EV-07 | Sistema muestra página de estado | Sistema | 403/404/500 según corresponda |
| EV-08 | Usuario instala la PWA | Usuario | Acceso futuro vía ícono (CU-08) |
| EV-09 | Sistema emite toast transversal | Sistema | Informa resultado de eventos globales |
| EV-10 | Usuario cambia contexto territorial activo | Usuario | El contenido y alcances se recalculan para el territorio elegido |

---

## Excepciones

| # | Situación | Manejo esperado |
|---|---|---|
| EX-01 | Credencial presente pero corrupta o manipulada | Tratar como anónimo; redirigir a identificación; jamás exponer detalle técnico |
| EX-02 | Usuario desactivado con credencial vigente | Sesión inválida (RN-F01-03): denegar con mensaje neutro |
| EX-03 | Cookies/almacenamiento de sesión bloqueados por el navegador | Aviso explicativo; el sitio público permanece usable; el dashboard no opera sin sesión |
| EX-04 | Fallo al recargar la identidad autoritativa | Pantalla de error con reintento; **prohibido** continuar con identidad previa obsoleta o privilegiada |
| EX-05 | Actualización manual (refresh) en ruta profunda del dashboard | El guard re-evalúa todo; con sesión válida se restaura la misma vista |
| EX-06 | Botón atrás tras cerrar sesión | No restaurar ninguna vista protegida (RN-F01-09) |
| EX-07 | Varias pestañas abiertas; cierre de sesión en una | Las demás pestañas detectan el estado al navegar y aplican FA-1/FA-2; no muestran contenido nuevo protegido |
| EX-08 | Destino original eliminado entre la redirección y el retorno | Aterrizar en el inicio del dashboard con aviso informativo |
| EX-09 | Ruta con patrón malicioso o manipulada | Tratarla como inexistente: 404, sin revelar estructura interna |
| EX-10 | Fallo repetido al cargar una vista | Patrón ERROR con reintento limitado y salida clara; sin bucles infinitos de reintento automático |

---

## Dependencias

- **Depende de**: ninguna. F01 es la raíz del grafo de features.
- **Frontera con F02 (Autenticación)**: el guard de F01 decide *cuándo* pedir identificación y a dónde retornar; *cómo* se identifica el coordinador (formulario, MFA, recuperación) es F02. Ambas comparten el contrato "identificación exitosa → sesión válida con rol y asignaciones".
- **Consumida por**: todas las features F02–F17. Cada una renderiza su contenido dentro de uno de los dos shells y debe respetar sus convenciones (estados de vista, sistema visual, accesibilidad, español).

---

## Impacto

| Área | Efecto |
|---|---|
| Módulo Plataforma y Núcleo | Propietario de F01: shells, guards, design system, páginas legales, PWA |
| Portal Público (M1) | Su formulario vive dentro del shell público y hereda footer legal y convenciones |
| Gestión Local (M2) | Vive en el shell autenticado con sidebar de Coordinador Local |
| Supervisión Territorial (M3) | Vive en el shell autenticado con sidebar de Coordinador País |
| Consola Global (M4) | Vive en el shell autenticado con sidebar restringida a roles globales |
| Notificaciones (F17) | Sus mensajes llegan al usuario a través de los toasts transversales del shell |
| Todas las specifications futuras | Deben declarar conformidad con RN-F01 (estados, color, accesibilidad, español) |

---

## UX Funcional

**Shell público — cómo debe sentirse:**
- **Confianza institucional inmediata**: sobrio, ordenado, serio. El visitante debe percibir que sus datos estarán protegidos antes de entregarlos.
- **Claridad anticipada**: saber en segundos qué es el programa, qué datos pedirán y cuánto tomará.
- **Cero fricción**: sin cuentas, sin pasos innecesarios; la información legal a un toque, nunca impuesta como muro.
- **Fluidez móvil**: cómodo con una mano, textos legibles, botones alcanzables con el pulgar.

**Shell autenticado — cómo debe sentirse:**
- **Herramienta de trabajo eficiente**: el coordinador aterriza directo a lo suyo; nada decorativo compite con la operación.
- **Orientación permanente**: siempre visible dónde estoy (breadcrumb), quién soy (topbar) y qué territorio estoy gestionando (contexto activo).
- **Permisos sin sorpresas**: nunca descubre por error una sección ajena; si algo no le corresponde, el sistema se lo dice con respeto y le ofrece su camino.
- **Estabilidad**: sidebar y topbar fijos; solo el contenido cambia. La navegación se percibe instantánea, con estados de carga breves y visibles.

**Errores y estados — cómo deben sentirse:**
- Nunca culpan al usuario; explican qué pasó y qué hacer después.
- Jamás exponen tecnicismos ni detalles internos.
- Siempre ofrecen una salida evidente en un clic.

---

## Sistema Visual y Reglas de Color

> **Norma vinculante** derivada de la identidad de marca DFP. Aplica a ambos shells y a toda feature futura. Ninguna specification ni implementación puede introducir colores fuera de este sistema.

### Paleta por roles (no por "colores que aparecen")

| Rol | Token | Valor | Uso permitido | Uso prohibido |
|---|---|---|---|---|
| **Primario (marca)** | `primary` | `#1664F2` | Botones principales, enlaces, elementos interactivos, iconografía activa | Fondos grandes extensos; texto largo |
| **Primario oscuro** | `primary-dark` | `#072EA5` | Hover/pressed del primario, headers, texto de énfasis sobre claro | Grandes bloques de fondo salvo barra de navegación |
| **Acento dorado** | `accent` | `#C9A227` | Badges, alertas positivas puntuales, iconos destacados, CTA secundario — **con cuentagotas** | Fondos grandes; junto a azul saturado en la misma área (regla 4) |
| Fondo general | `bg-base` | `#F7F9FC` | Fondo de vistas | — |
| Fondo de tarjetas | `bg-surface` | `#FFFFFF` | Tarjetas, paneles, modales | — |
| Bordes/separadores | `border` | `#E2E8F0` | Líneas, divisores, bordes de input | — |
| Texto secundario | `text-secondary` | `#64748B` | Ayudas, metadatos, labels suaves | Texto principal extenso |
| Texto principal | `text-primary` | `#1E293B` | Todo el texto de lectura | — |

> Los neutros forman una escala gris con tinte azul deliberada (sensación profesional). Quedan excluidos de la interfaz los tonos originales cálidos o saturados intermedios (p. ej., negros con tinte cálido, celestes pastel como colores independientes).

### Distribución 60-30-10 (obligatoria en toda vista)
- **60% neutros**: fondos, tarjetas, espacio en blanco.
- **30% azul primario** (y sus tintes): navegación, headers, botones, iconografía.
- **≤10% dorado**: notificaciones, badges, un CTA destacado por vista.
- **Límite duro**: si el dorado supera el 10% de superficie visible, la vista incumple esta norma y debe corregirse.

### Tonos intermedios
- Prohibido definir colores independientes para "azul medio", "celeste", etc.
- Todo tono intermedio se obtiene como **tinte u opacidad del primario** (`#1664F2` al 20–40% sobre blanco) o del primario oscuro. Esto garantiza coherencia automática.

### Convivencia azul-dorado
- **Nunca** combinar azul vivo (`#1664F2`) y amarillo/dorado vivo en la misma área grande: ese contraste lee como "bandera", no como producto.
- El dorado aparece **siempre sobre neutro** (blanco o `#F7F9FC`), nunca adyacente al azul saturado.

### Colores semánticos (exclusivos para feedback de estado)
| Semántica | Uso | Restricción |
|---|---|---|
| Rojo (error) | Validaciones fallidas, sesión inválida, fallos | Solo feedback; nunca decoración ni branding |
| Verde (éxito) | Confirmaciones, operaciones completadas | Solo feedback |
| Ámbar (advertencia) | Avisos de atención (SLA próximo a vencer, etc.) | Solo feedback; distinguible del dorado de marca |

Los semánticos se usan con moderación, acompañados siempre de iconografía y texto (nunca color solo, por accesibilidad), y no participan de la distribución 60-30-10.

---

## Edge Cases

| # | Caso límite | Comportamiento exigido |
|---|---|---|
| EC-01 | Credencial válida de usuario desactivado hace minutos | Rechazo en la siguiente navegación (RN-F01-03); mensaje neutro sin revelar causa exacta |
| EC-02 | Coordinador con dos roles (local en sede A y país en X) | Sidebar = unión de secciones; cambio de contexto territorial disponible; permisos evaluados por rol efectivo en cada ruta |
| EC-03 | Coordinador local con varias sedes | Selector de sede activa en topbar; bandeja respeta la sede activa; opción "todas mis sedes" si el diseño de F09 lo define |
| EC-04 | Navegador con cookies bloqueadas | Público funciona; dashboard muestra explicación clara de requisito de sesión |
| EC-05 | Refresh manual en ruta profunda del dashboard | Re-validación completa; con sesión válida, misma vista restaurada |
| EC-06 | Atrás del navegador justo tras logout | Vista protegida NO se restaura; redirección a identificación o público |
| EC-07 | Dos pestañas; logout en una; navegar en la otra | Detección al navegar → FA-1/FA-2; sin contenido protegido nuevo |
| EC-08 | Deep link a ruta protegida compartido por mensajería | Destinatario anónimo → identificación con retorno al deep link si aún existe y tiene permiso |
| EC-09 | PWA instalada abierta tras semanas sin uso | Sesión muerta → FA-2 con mensaje; tras identificarse, continúa normal |
| EC-10 | Acceso por conexión no segura | Traslado automático a la versión segura antes de cualquier contenido |
| EC-11 | Reloj del dispositivo alterado | La vigencia de sesión la determina el servidor, nunca el reloj local |
| EC-12 | Ventana de incógnito | Flujo completo funciona durante la ventana; nada persiste al cerrarla |
| EC-13 | Retorno post-identificación a recurso que fue eliminado mientras tanto | Inicio del dashboard + aviso informativo (RN-F01-08) |
| EC-14 | URL manipulada con patrones extraños | 404 genérico; sin reflejar la entrada ni revelar estructura de rutas |
| EC-15 | Vista cuyo contenido tarda demasiado | Estado CARGANDO con límite temporal razonable → patrón ERROR con reintento manual; sin esperas eternas silenciosas |

---

## Criterios de Aceptación

### Funcionales
- [ ] **CA-01** Dado un visitante anónimo, al acceder a la raíz ve el shell público completo (header, contenido, footer legal) sin errores.
- [ ] **CA-02** El footer legal aparece en el 100% de las páginas públicas e incluye: aviso resumido, enlace a política completa, canal Habeas Data y versión/fecha.
- [ ] **CA-03** Dado un anónimo que solicita una ruta protegida, es redirigido a identificación; tras identificarse con éxito aterriza en el destino original.
- [ ] **CA-04** Dado un coordinador con sesión válida, el dashboard muestra únicamente las secciones de su rol efectivo.
- [ ] **CA-05** Dado un coordinador que solicita una ruta de otro rol, recibe 403 sin ningún dato parcial de dicha sección.
- [ ] **CA-06** Al expirar la sesión, la siguiente navegación muestra mensaje explicativo y redirige a identificación.
- [ ] **CA-07** Tras cerrar sesión, atrás/adelante del navegador no restauran ninguna vista protegida.
- [ ] **CA-08** Una ruta inexistente muestra 404 con salidas de navegación claras según el estado de sesión.
- [ ] **CA-09** Un error interno muestra 500 amigable, sin stack trace ni detalles técnicos, con opciones reintentar/volver.
- [ ] **CA-10** Un coordinador autenticado sin sedes asignadas ve el estado "Sin asignaciones" y no puede operar solicitudes.
- [ ] **CA-11** Toda vista emplea exclusivamente los patrones CARGANDO/CONTENIDO/VACÍA/ERROR.
- [ ] **CA-12** El rol y las asignaciones se recargan de la fuente de verdad en cada navegación del dashboard: un cambio de asignaciones se refleja sin necesidad de volver a identificarse.
- [ ] **CA-13** Una credencial de usuario desactivado es rechazada en la siguiente navegación.
- [ ] **CA-14** Las redirecciones preservan el destino original; si este desapareció, aterrizan en el inicio del dashboard con aviso.
- [ ] **CA-15** Toda la interfaz está en español; no existen textos mezclados en otro idioma.
- [ ] **CA-16** La navegación completa (ambos shells) es operable por teclado con foco visible en todo momento.
- [ ] **CA-17** El shell público es plenamente usable en viewport de 320px de ancho.
- [ ] **CA-18** El manifest PWA es válido y permite instalación en dispositivos compatibles.
- [ ] **CA-19** El acceso por conexión no segura traslada automáticamente a la versión segura.
- [ ] **CA-20** Las páginas legales muestran versión y fecha del documento.

### Visuales (norma de color vinculante)
- [ ] **CA-21** En cada vista, el dorado `#C9A227` no supera el 10% de la superficie visible; la distribución general respeta 60% neutros / 30% primario / ≤10% acento.
- [ ] **CA-22** No existe en la interfaz ningún color intermedio independiente: todos los tonos azules medios son tintes/opacidades (20–40%) de `#1664F2` o `#072EA5`.
- [ ] **CA-23** Ninguna área grande combina azul vivo `#1664F2` con dorado vivo en la misma región; el dorado aparece únicamente sobre fondos neutros (`#FFFFFF` o `#F7F9FC`).
- [ ] **CA-24** Los únicos rojo/verde/ámbar presentes son semánticos y aparecen exclusivamente asociados a feedback de estado con icono y texto, nunca como decoración.
- [ ] **CA-25** Los neutros usados son exactamente la escala definida (`#F7F9FC`, `#FFFFFF`, `#E2E8F0`, `#64748B`, `#1E293B`); no aparecen grises cálidos ni negros con tinte distinto.
- [ ] **CA-26** Todos los pares texto/fondo del sistema cumplen contraste WCAG 2.1 AA, incluidos los textos sobre primario y los estados semánticos.

---

## Observaciones

1. **Contrato con F02**: el único punto de acople entre F01 y la Autenticación es "identificación exitosa produce sesión válida con rol y asignaciones". La Specification de F01 debe dejar este contrato explícito para que F02 lo implemente sin ambigüedad.
2. **El sistema de color es ley**: la sección "Sistema Visual y Reglas de Color" debe trasladarse a tokens nombrados en la Specification (ningún valor hexagonal suelto en componentes). Las features F02–F17 heredan estos tokens; sus specifications no redefinen colores, solo consumen roles.
3. **Seguridad en profundidad**: ocultar secciones (sidebar) es UX; el guard y los permisos por feature son seguridad. Las specifications de features hijas deben replicar la validación de permisos aunque el shell ya haya filtrado la navegación.
4. **Puertas de calidad sugeridas para la Specification**: auditoría de contraste automatizada, prueba de navegación por teclado, verificación de los CA-21..26 mediante revisión de tokens (no medición pixel a pixel).
5. **Fuera de alcance recordado**: login operativo (F02), cualquier dato real (F03+), offline avanzado, modo oscuro, multi-idioma activo.
6. **Próximo paso**: generar la Specification técnica de F01 (skill `software-design-specification`), usando este FeatureFlow como única fuente de comportamiento, y el análisis técnico previo si se desea (skill `analisis-tecnico-feature`).

---

*FeatureFlow generado como fuente de verdad funcional de F01. Features restantes del catálogo pendientes de su propio flujo funcional.*
