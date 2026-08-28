# PRD: Sistema de Registro y Gestión de Estudiantes por Sede

## 1. Resumen ejecutivo
Plataforma web para registrar, consolidar y analizar los datos de los estudiantes de los distintos programas educativos ofrecidos por la iglesia, a través de múltiples sedes en distintas ciudades y países. Reemplaza el proceso actual (formato en papel → transcripción manual a Excel por sede) por un sistema centralizado con control de acceso por rol, que elimina duplicados y permite ver el panorama completo desde un solo dashboard.

## 2. Problema y objetivo
Hoy el registro de estudiantes se lleva en un formato único en papel que luego se tabula manualmente en Excel, sede por sede. Esto produce:
- Registros duplicados entre sedes.
- Ninguna vista consolidada del total de estudiantes, programas y sedes.
- Generación de reportes lenta y manual.

**Objetivo:** centralizar el registro de estudiantes de todas las sedes y programas en un solo sistema, con acceso controlado por rol, que permita a la administración general ver el panorama completo y a cada sede gestionar únicamente su propia información.

## 3. Usuarios objetivo
- **Superadmin** — control total del sistema, todas las sedes y programas.
- **Coordinador** — gestiona un programa dentro de una sede específica.
- **Tutor** — da seguimiento a los alumnos de un programa y sede específicos, y sube material didáctico.
- No existe rol de alumno; los alumnos son datos gestionados por los roles anteriores, no usuarios del sistema.

## 4. Alcance

### Incluido en el MVP
- Registro y gestión de estudiantes, con ficha de datos completa (ver sección 8).
- Lógica condicional por edad: si el alumno es menor de edad, se solicitan los datos del representante legal.
- Registro del estado de consentimiento de habeas data (checkbox + enlace al documento firmado).
- Gestión de sedes, programas, coordinadores y tutores.
- Carga de material didáctico por parte del tutor.
- Dashboard general con distribución y caracterización de la población (sección 8).
- Control de acceso por rol (RBAC) según lo definido en la sección 6.
- Interfaz en español.

### Explícitamente fuera de alcance
- Rol o módulo de alumno (login propio, portal del estudiante).
- Integraciones externas (exportación automática, notificaciones por correo/WhatsApp, sistemas de terceros) — el MVP es autónomo.
- Soporte multi-idioma (se asume solo español; no se confirmó explícitamente, ver sección 13).
- Captura de datos sensibles opcionales (salud, etnia) y consentimiento de imagen/video (formularios F-HDB-003/004) — no se solicitaron y no forman parte del MVP.
- Firma digital del consentimiento dentro del sistema (el consentimiento se firma en papel; el sistema solo registra el estado y enlaza el documento).

## 5. Stack técnico (fijo)
- **Frontend/Framework:** Next.js (App Router).
- **Backend/Base de datos:** Supabase (PostgreSQL).
- **Autenticación:** Supabase Auth.
- **Control de acceso:** RBAC (Role-Based Access Control).

**Notas de versión y consideraciones actuales** (verificadas por búsqueda web — Context7 no estaba conectado en el momento de escribir este documento; se recomienda re-verificar con Context7 antes de iniciar el desarrollo):
- Next.js 16.x es la línea estable actual (16.3.2 al momento de escribir), con App Router como configuración por defecto, Turbopack como bundler por defecto, y el nuevo modelo de caché explícito vía directiva `"use cache"` (Cache Components). Next.js publica parches de seguridad de forma regular; revisar el changelog antes de fijar la versión exacta del proyecto.
- Supabase recomienda implementar RBAC combinando **Row Level Security (RLS)** con **custom claims** inyectados en el JWT mediante un *Custom Access Token Auth Hook*: se define una función `authorize()` en Postgres que lee el rol del usuario desde el JWT y se referencia dentro de cada policy de RLS. Dado que este sistema necesita permisos acotados por sede **y** por programa (no solo por rol global), se recomienda un modelo de "membresías" (tabla `user_roles` o `memberships` que vincule usuario + rol + sede + programa) en vez de un rol único y estático por usuario, siguiendo el patrón recomendado por la documentación oficial de Supabase para RBAC multi-tenant.
- Nunca usar la `service_role key` de Supabase en código de cliente; toda la lógica de permisos por sede/programa debe reforzarse a nivel de base de datos con RLS, no solo en la aplicación.

## 6. Roles y permisos (RBAC)

| Rol | Alcance | Puede ver | Puede crear | Puede editar | Puede borrar |
|---|---|---|---|---|---|
| Superadmin | Todas las sedes y programas | Todo | Todo (sedes, programas, usuarios, alumnos) | Todo | Todo |
| Coordinador | Su sede + su programa | Tutores y alumnos de su sede/programa | Tutores y alumnos de su sede/programa | Tutores y alumnos de su sede/programa | Nada (sin permiso de borrado) |
| Tutor | Su sede + su programa | Alumnos de su sede/programa | Material didáctico | Seguimiento/asistencia de sus alumnos; material didáctico | Su propio material didáctico |

## 7. Flujos críticos de usuario
1. **Registro de un nuevo alumno** (coordinador): completa la ficha del alumno → el sistema calcula la edad automáticamente → si es menor de edad, se muestran los campos del representante legal → coordinador marca el checkbox de habeas data y adjunta/enlaza el documento firmado → guarda.
2. **Seguimiento de un alumno** (tutor): tutor entra a su lista de alumnos (filtrada por su sede/programa) → abre un alumno → registra asistencia/seguimiento.
3. **Carga de material didáctico** (tutor): tutor sube un archivo/recurso asociado a su programa y sede.
4. **Consulta del panorama general** (superadmin): entra al dashboard → filtra por sede, programa, edad, sexo, estrato y/o departamento/municipio → visualiza la distribución y caracterización de la población.
5. **Gestión de sedes y programas** (superadmin): crea una nueva sede o programa y asigna coordinador(es) y tutor(es).

## 8. Requisitos funcionales

### 8.1 Ficha del alumno
Campos siempre visibles:
- Nombres, apellidos
- Fecha de nacimiento
- Edad (autocalculada a partir de la fecha de nacimiento)
- Tipo de documento, número de documento
- Teléfono, correo
- Dirección, barrio, departamento, municipio
- Sexo
- Estrato
- Iglesia, denominación, pastor, sede, coordinador
- Colegio, grado
- Consentimiento de habeas data: checkbox + enlace al documento firmado

Campos condicionales (solo si el alumno es menor de edad, según la edad autocalculada):
- Datos del padre: nombre, tipo de documento, número de documento, teléfono, correo
- Datos de la madre: nombre, tipo de documento, número de documento, teléfono, correo

### 8.2 Gestión de sedes, programas y usuarios
- CRUD de sedes y programas (solo superadmin).
- Asignación de coordinadores y tutores a una sede/programa específicos (solo superadmin).

### 8.3 Material didáctico
- Los tutores pueden subir material asociado a su sede/programa.

### 8.4 Dashboard general
- Vista consolidada de todos los alumnos, con filtros combinables por: sede, programa, edad, sexo, estrato y departamento/municipio.
- Muestra la caracterización de la población y su distribución según esos cortes.

## 9. Integraciones externas
Ninguna para el MVP. El sistema es autónomo.

## 10. Diseño y paleta de colores
Identidad visual ya definida por el usuario:

| Rol del color | Hex | Uso |
|---|---|---|
| Primario | `#1664F2` | Botones principales, links, elementos interactivos |
| Primario oscuro | `#072EA5` | Hover states, headers, texto de énfasis |
| Acento (dorado) | `#C9A227` | Alertas positivas, badges, íconos destacados, CTA secundarios — uso mínimo, nunca como fondo grande |
| Fondo general | `#F7F9FC` | Fondo base de la aplicación |
| Fondo de tarjetas | `#FFFFFF` | Tarjetas y contenedores |
| Bordes/separadores | `#E2E8F0` | Líneas divisorias |
| Texto secundario | `#64748B` | Texto de apoyo |
| Texto principal | `#1E293B` | Texto principal de la interfaz |

**Reglas de aplicación:**
- Regla 60-30-10: 60% neutros (fondos, tarjetas, espacios en blanco), 30% azul primario (navegación, headers, botones, iconografía), 10% acento dorado (solo para llamar la atención puntual: notificaciones, badges, un CTA importante). Si el dorado supera el 10%, la interfaz pierde seriedad.
- Los tonos intermedios de azul se generan como variantes de opacidad/tint del primario (`#1664F2` al 20-40% sobre blanco) en vez de definir colores independientes, para mantener coherencia visual.
- Nunca combinar azul vivo y amarillo/dorado vivo en un área grande — el acento debe aparecer sobre fondo neutro, no junto al azul saturado.

## 11. Requisitos no funcionales
- **Idioma:** interfaz solo en español (supuesto — no confirmado explícitamente; ver sección 13).
- **Protección de datos:** el sistema maneja datos personales de menores de edad y de sus representantes legales. El control de acceso por sede/programa debe reforzarse a nivel de base de datos (RLS), no solo en la interfaz, dado el carácter sensible de la información.
- **Multi-sede / multi-país:** el modelo de datos debe soportar sedes en distintas ciudades y países desde el diseño inicial.
- **Auditoría básica:** quién creó/editó cada registro y cuándo (recomendado dado que hay tres roles con distintos niveles de edición).

## 12. Métricas de éxito
- Eliminación de registros duplicados / datos consolidados en una sola fuente de verdad.
- Reducción del tiempo necesario para generar un reporte consolidado (de un proceso manual de días a un reporte inmediato desde el dashboard).
- Adopción: todas las sedes cargando sus datos activamente en el sistema.

## 13. Restricciones y supuestos
- **Fecha objetivo:** 24 de agosto de 2026.
- Presupuesto y tamaño de equipo: no se especificaron con detalle más allá de la fecha objetivo.
- Supuesto: interfaz solo en español (no se confirmó explícitamente pese a preguntarse; ajustar si es incorrecto).

## 14. Riesgos conocidos
- **Riesgo de cronograma:** la fecha objetivo (24 de agosto de 2026) está muy próxima; se recomienda validar con el equipo de desarrollo si es viable un MVP completo (registro, RBAC por sede/programa, dashboard con 6 cortes) en ese plazo, o si conviene recortar alcance para una primera entrega.
- **Riesgo de datos sensibles:** al tratarse de datos de menores de edad y representantes legales, un error en las políticas de RLS podría exponer información entre sedes; se recomienda pruebas exhaustivas de RLS antes de producción.
- **Riesgo de adopción:** el sistema depende de que coordinadores y tutores de todas las sedes migren del hábito actual (papel/Excel) al nuevo sistema; conviene considerar un plan de capacitación/migración de datos históricos, aunque quede fuera del alcance técnico de este PRD.
