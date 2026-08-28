# PROPUESTA DE ESTRUCTURA ORGANIZACIONAL Y MODELO OPERATIVO
## PROGRAMA SOCIAL - IGLESIA DIOS FUENTE DE PODER (DFP)
**Documento Técnico de Diseño y Gobernanza de Datos**  
**Fecha:** 20 de agosto de 2026  
**Versión:** 1.0  
**Estado:** Borrador de Trabajo para Desarrollo  

---

## 1. Contexto y Objetivos del Modelo

La **Iglesia Dios Fuente de Poder (DFP)**, con presencia nacional e internacional, implementará un programa social enfocado en el desarrollo positivo y acompañamiento de niños, niñas, adolescentes (NNA) y jóvenes en sus comunidades. Dado que la operación del programa involucrará el tratamiento de datos personales de menores de edad, se requiere diseñar un sistema de información y un modelo operativo que garantice de forma estricta los derechos fundamentales al **Habeas Data, la privacidad y el Interés Superior del Menor**, bajo el principio de **mínimo acceso necesario**.

Este documento establece la estructura organizacional, los roles, el modelo de alcance territorial independiente, y la matriz de control de acceso basada en roles y territorios (RBAC + TBAC) que servirá de insumo oficial para que **Claude Code** desarrolle el sistema.

---

## 2. Organigrama Jerárquico-Territorial

El modelo organizacional separa estrictamente el **Rol Funcional** (qué acciones puede realizar el usuario) del **Alcance Territorial** (en qué parte de la estructura geográfica o de sedes puede ejecutarlas). 

```
                    ┌──────────────────────────────────────┐
                    │         Coordinador General          │ (Nivel Global)
                    │  (Administración y Oficial de Datos) │
                    └──────────────────┬───────────────────┘
                                       │
                    ┌──────────────────▼───────────────────┐
                    │         Coordinadores (País)         │ (Nivel Nacional)
                    │     (Supervisión y Enlaces de Zona)  │
                    └──────────────────┬───────────────────┘
                                       │
                    ┌──────────────────▼───────────────────┐
                    │       Coordinadores (Sede/Igl.)      │ (Nivel Local)
                    │      (Gestión y Registro de Fichas)  │
                    └──────────────────┬───────────────────┘
                                       │
                    ┌──────────────────▼───────────────────┐
                    │               Tutores                │ (Acompañamiento Directo)
                    │     (Pedagogía y Registro Diario)    │
                    └──────────────────┬───────────────────┘
                                       │
                    ┌──────────────────▼───────────────────┐
                    │         Alumnos (NNAJ)               │ (Participantes del Programa)
                    │      (Asentimiento y Actividades)    │
                    └──────────────────────────────────────┘
```

---

## 3. Tabla de Roles, Funciones y Responsabilidades

Para dar cumplimiento a las directrices de protección a la infancia y al principio de **"Acción sin Daño"**, las funciones de los roles se clasifican en tres categorías independientes:
*   **Funciones Operativas (O):** Acompañamiento, pedagogía, lúdica y registro diario de campo.
*   **Funciones Administrativas (A):** Registro, matriculación, gestión territorial y gobernanza institucional.
*   **Funciones de Protección de Información (P):** Aseguramiento de Habeas Data, control de accesos, custodia documental y gestión de incidentes.

| Rol | Nivel Jerárquico | Tipo | Función Principal | Responsabilidades Clave |
| :--- | :--- | :--- | :--- | :--- |
| **Coordinador General** | **Nivel 1 (Global)** | **A / P** | Dirección global del programa social y rectoría de la protección de datos a nivel internacional. | • Definir directrices lúdicas y pedagógicas globales.<br>• Ejercer la función de **Oficial de Protección de Datos** a nivel internacional.<br>• Auditar de forma aleatoria logs globales de acceso.<br>• Reportar incidentes de seguridad críticos a las autoridades de control si aplica. |
| **Coordinador** | **Nivel 2 (Nacional / Regional / Local)** | **A / O** | Gestión administrativa, registro nominal y supervisión de la operación de la oferta en su territorio asignado. | • Habilitar nuevas sedes, iglesias y programas de su territorio.<br>• Registrar y matricular alumnos tras verificar los soportes de representación legal.<br>• Validar que las autorizaciones de Habeas Data estén firmadas.<br>• Activar protocolos de emergencia psicosocial y rutas de restablecimiento de derechos. |
| **Tutor** | **Nivel 3 (Grupo / Aula)** | **O** | Acompañamiento pedagógico directo, desarrollo del proyecto de vida y formación lúdico-formativa. | • Ejecutar las sesiones lúdicas y registrar asistencias básicas.<br>• Guiar al alumno en la construcción lúdica de su proyecto de vida.<br>• Firmar y cumplir de forma obligatoria el **Código Ético de Buen Trato**.<br>• Reportar de inmediato situaciones de riesgo o sospechas de vulneración al Coordinador Local. |
| **Alumno (NNAJ)** | **Nivel 4 (Participante)** | **O** | Sujeto activo de derechos y protagonista de su propio desarrollo dentro del programa social. | • Ejercer de forma voluntaria su **derecho a ser escuchado** y expresar sus opiniones.<br>• Otorgar su **asentimiento lúdico e informado** para participar en los talleres.<br>• Participar en encuestas lúdicas de satisfacción y buzones de sugerencias. |

---

## 4. Modelo de Alcance Territorial Independiente

El rol de un usuario determina **qué** acciones puede realizar en el sistema, pero su alcance territorial determina **dónde** (en qué nodo de la jerarquía geográfica) se aplican esas acciones. Esta independencia conceptual permite al programa de la Iglesia DFP expandirse internacionalmente sin modificar la estructura principal del software.

### Jerarquía Territorial Estándar:
`[Mundo] ➔ [País] ➔ [Región / Departamento] ➔ [Ciudad / Municipio] ➔ [Iglesia / Sede] ➔ [Programa] ➔ [Grupo] ➔ [Tutor] ➔ [Alumno]`

### Ejemplos de Asignación de Permisos Cruzados:

*   **Caso 1: Coordinador Local de Sede**
    *   **Usuario:** Carlos Mendoza.
    *   **Rol:** `Coordinador`.
    *   **Alcance Territorial:** `Colombia ➔ Atlántico ➔ Barranquilla ➔ Sede Central DFP`.
    *   **Efecto en el Sistema:** Carlos solo puede ver y editar la información de los alumnos, tutores y grupos asociados a la Sede Central de Barranquilla. No tiene acceso a datos de otras sedes de Colombia ni de otros países.
*   **Caso 2: Coordinador de País**
    *   **Usuario:** Marie Dubois.
    *   **Rol:** `Coordinador`.
    *   **Alcance Territorial:** `Francia ➔ [Todas las Regiones] ➔ [Todas las Ciudades] ➔ [Todas las Sedes]`.
    *   **Efecto en el Sistema:** Marie tiene acceso administrativo a todas las sedes y programas operados por la Iglesia DFP en Francia, pero sus credenciales no le permiten visualizar registros de Colombia u otros territorios internacionales.
*   **Caso 3: Tutor de Grupo Específico**
    *   **Usuario:** Elena Gómez.
    *   **Rol:** `Tutor`.
    *   **Alcance Territorial:** `Colombia ➔ Atlántico ➔ Barranquilla ➔ Sede Central DFP ➔ Programa Sacúdete ➔ Grupo A`.
    *   **Efecto en el Sistema:** Elena solo puede registrar asistencias y avances del *Grupo A* del programa *Sacúdete* de su sede. No puede ver las fichas de alumnos de otros tutores ni de otros grupos de su misma iglesia.

---

## 5. Matriz de Permisos (RBAC + TBAC)

Esta matriz combina el control basado en roles con el control basado en territorio, aplicando estrictamente el **principio de mínimo privilegio**.

| Rol / Función | Datos de Identificación Base | Datos Socioeconómicos y Familiares | Percepciones de Bienestar Emocional | Fotografías, Videos y Imagen | Logs de Auditoría y Configuración de Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Coordinador General** (Global) | **Consultar** (Todas las sedes para fines de consolidación). | **Consultar** (Datos agregados/anonimizados para estadísticas globales). | **Restringido** (Solo datos agregados disociados de la identidad real). | **Consultar** (Verificar cumplimiento de consentimientos globales). | **Consultar y Modificar** (Logs, accesos y parámetros globales de seguridad). |
| **Coordinador** (Local) | **Consultar y Modificar** (Solo menores dentro de su Sede/Iglesia asignada). | **Consultar y Modificar** (Registros de su sede con previa validación de la firma de padres). | **Restringido** (No puede acceder a valoraciones íntimas individuales de psicología). | **Consultar y Modificar** (Cargar autorizaciones de imagen firmadas de su sede). | **Consultar** (Logs de transacciones de su sede específica). |
| **Tutor** (Grupo) | **Consultar** (Solo nombres, edades y contactos de acudientes de su propio grupo). | **Restringido** (No requiere conocer los ingresos del hogar para su labor formativa). | **Restringido** (Solo registra observaciones conductuales lúdicas de campo). | **Restringido** (Solo puede tomar imágenes si el sistema le reporta consentimiento activo). | **Prohibido** (No tiene permisos sobre registros de logs o parametrización). |
| **Alumno** (NNAJ) | **Consultar** (Acceder a su propio perfil de usuario de forma segura). | **Prohibido** (No tiene acceso a fichas del hogar de sus padres). | **Consultar y Registrar** (Autoevaluar voluntariamente sus proyectos de vida). | **Prohibido** (No tiene permisos de modificación sobre archivos de imagen). | **Prohibido** (No tiene accesos administrativos de ninguna clase). |

---

## 6. Reglas de Acceso a la Información y Datos Sensibles

Para salvaguardar la intimidad familiar y cumplir con el enfoque de **"Acción sin Daño"**, el diseño del sistema debe aplicar las siguientes reglas lógicas inquebrantables:

1.  **Restricción Absoluta de la "Historia de Vida" Traumática:** Los tutores y coordinadores tienen **terminantemente prohibido interrogar, almacenar o registrar de manera detallada en el sistema relatos sobre maltrato, abuso sexual o actividades delictivas** del menor o sus familiares. En caso de que se revele dicha información espontáneamente, el profesional psicosocial a cargo deberá abordarlo fuera del sistema de caracterización estándar, implementando el protocolo de derivación legal de reserva bajo secreto profesional.
2.  **Visibilidad Condicionada del Registro de Imagen:** El sistema bloqueará de forma automática la carga o visualización de cualquier material multimedia (fotos/videos) de un menor si no se encuentra cargado, verificado y auditado el respectivo **Formato de Autorización de Uso de Imagen** firmado por el representante legal del menor.
3.  **Segregación de Datos para Análisis:** Los datos de bienestar emocional íntimo (escalas de percepción de soledad o tristeza) se disociarán lógicamente de la identidad real del menor mediante el uso de tokens temporales o identificadores anónimos, utilizándose únicamente de forma agregada para la planeación metodológica.

---

## 7. Modelos de Operación: Relación, Asignación y Supervisión

### A. Modelo de Asignación de Alumnos a Tutores
*   **Asignación Dinámica por Grupo:** Los alumnos se vinculan a un programa y son asignados a un *Grupo* específico. El tutor hereda el acceso de visualización de su grupo correspondiente. El tutor no es "dueño" del registro del menor.
*   **Pérdida de Acceso por Desvinculación:** Si un alumno cambia de grupo o es trasladado de sede por motivos familiares, el tutor del grupo de origen **pierde de forma automática e inmediata toda visibilidad** sobre el expediente del menor, transfiriéndose los accesos al tutor del nuevo grupo asignado.

### B. Modelo de Supervisión Multidimensional
*   **Supervisión Administrativa Local:** El Coordinador Local realiza el seguimiento técnico de asistencias y permanencia escolar de la sede.
*   **Control Social Familiar:** Se habilitará de forma periódica la aplicación de la **Encuesta de Satisfacción** y la apertura del **Buzón de Sugerencias** para que las familias y los menores participen activamente evaluando el trato y la calidad de la intervención.
*   **Asistencia Técnica de Gobernanza:** El Coordinador General y el Oficial de Protección de Datos brindarán capacitación continua a tutores sobre el Código Ético y la manipulación segura de archivos de caracterización.

### C. Auditoría Inalterable de Acciones (Logs de Trazabilidad)
En concordancia con el principio de **Responsabilidad Demostrada (Accountability)**, el software registrará de forma automática e inalterable las siguientes acciones en un repositorio de seguridad con cifrado AES-256:
*   **Read Logs:** Registro de quién, cuándo y desde qué IP se consultó el expediente de un menor de edad.
*   **Write Logs:** Registro del cambio exacto realizado en cualquier ficha de caracterización, asociándolo inequívocamente al usuario responsable.
*   **Alertas de Acceso Sensible:** El sistema enviará una notificación automatizada al Coordinador General cada vez que se descarguen reportes estadísticos o listados consolidados de variables de salud o bienestar de los menores.
*   **Logs Inmutables:** Ningún rol de usuario (incluidos los administradores del sistema) podrá editar o eliminar los registros de logs de auditoría.

---

## 8. Riesgos de Protección de Datos Identificados

| Riesgo Detectado | Probabilidad | Impacto | Mecanismo de Mitigación Legal y Metodológico |
| :--- | :--- | :--- | :--- |
| **Acceso no autorizado de tutores a historias clínicas o familiares complejas**. | Alta | Alto | **Separación técnica de componentes**: Las observaciones íntimas de salud mental se gestionan por psicólogos habilitados fuera del sistema estándar del tutor. |
| **Fuga o robo de información de menores en iglesias locales con baja seguridad digital**. | Media | Crítico | **Cifrado de base de datos** y prohibición de descargas locales de planillas de estudiantes sin previa autorización cifrada. |
| **Uso de imágenes de los niños en redes sociales de las iglesias sin autorización de imagen**. | Alta | Medio | **Diseño bloqueante**: Bloqueo lógico de carga multimedia en la base de datos de imagen si el perfil del menor no cuenta con el check de consentimiento firmado. |
| **Invasión a la intimidad familiar mediante preguntas económicas exhaustivas**. | Media | Medio | **Diligenciamiento exclusivo por adultos**: Las encuestas de caracterización de vivienda se diligencian solo en la entrevista inicial con el acudiente. |

---

## 9. Recomendaciones para el Diseño Técnico Posterior del Sistema (Para Claude Code)

1.  **Arquitectura de Datos Segregada (Multi-tenant):** Estructurar la base de datos utilizando esquemas separados por sedes (inquilinos) o mediante políticas de seguridad a nivel de fila (Row-Level Security - RLS) en PostgreSQL para evitar accesos geográficos cruzados.
2.  **Cifrado de Datos en Tránsito y en Reposo:** Encriptar todos los datos catalogados como sensibles (salud, discapacidades, etnias, bienestar) utilizando el algoritmo de cifrado avanzado **AES-256** antes de su almacenamiento físico.
3.  **Interfaces Móviles Restringidas:** Las aplicaciones que utilicen los tutores en el territorio para el control de asistencia no deben permitir la captura de pantalla de los listados de menores, ni el almacenamiento de datos en la memoria interna (caché local) del dispositivo móvil tras cerrar la sesión.
4.  **Flujos de Trabajo de Derivación Legal (Rutas de Alerta):** El software debe incorporar un botón de alerta silencioso para que el tutor o coordinador reporte de manera confidencial y prioritaria sospechas de vulneración de derechos, facilitando la activación inmediata de la ruta legal de protección ante las Comisarías de Familia.
