# Programa Social DFP - Arquitectura Integral Multi-Programa

## Resumen Ejecutivo

Este documento define el modelo de negocio completo para el **sistema de información integral de la Iglesia Dios Fuente de Poder (DFP)**. DFP es la entidad principal que opera **múltiples programas sociales** a nivel nacional e internacional:

1. **Nueva Generación** — Enfoque en niños, niñas y adolescentes (NNA) en desarrollo integral
2. **Recién Convertido** — Acompañamiento y discipulado inicial para nuevos creyentes
3. **Discipulado** — Formación continua y profundización espiritual

Cada programa tiene su **coordinador de programa** y **tutores** asignados. El sistema cubre todo el ciclo de vida: captación (intake), matrícula completa, asignación a grupos/tutores, seguimiento pedagógico, y **caracterización psicosocial** mediante dos tipos de formularios: uno básico y uno completo para poblaciones vulnerables.

---

## Contexto Organizacional

### Estructura Jerárquica de DFP

```
DFP (Entidad Global)
├── Coordinador General (Nivel Global - Dirección + Oficial de Datos)
├── Coordinadores de País/Región (Nivel Nacional - Supervisión multi-programa)
└── Por cada Sede/iglesia local:
    ├── Programa "Nueva Generación"
    │   ├── Coordinador de Programa Nueva Generación
    │   └── Tutores de Grupos (NNA)
    ├── Programa "Recién Convertido"
    │   ├── Coordinador de Programa Recién Convertido
    │   └── Tutores de Grupos (Jóvenes/Adultos nuevos creyentes)
    └── Programa "Discipulado"
        ├── Coordinador de Programa Discipulado
        └── Tutores de Grupos (Discipulado continuo)
```

### Jerarquía Territorial (se mantiene)
`[Mundo] → [País] → [Región/Departamento] → [Ciudad/Municipio] → [Iglesia/Sede] → [Programa] → [Grupo] → [Tutor] → [Alumno]`

---

## Roles, Funciones y Responsabilidades

| Rol | Nivel | Programa(s) | Funciones Principales |
|-----|-------|-------------|----------------------|
| **Coordinador General** | Global | Todos | Dirección global, Oficial de Datos, auditoría, incidentes críticos |
| **Coordinador País/Región** | Nacional | Todos | Supervisión multi-programa por territorio, KPIs, reasignación, reportes |
| **Coordinador de Programa** | Local (Sede) | **Uno específico** | Gestión administrativa del programa en su sede: matrículas, grupos, tutores, seguimiento, citas, validación documentación, alertas psicosociales |
| **Tutor** | Grupo | **Uno específico** | Acompañamiento pedagógico directo, registro asistencias, proyecto de vida, observaciones conductuales, reporte de riesgo, formulario psicosocial (aplicación) |
| **Alumno (NNAJ)** | Participante | **Uno específico** | Participante activo, asentimiento, autoevaluación proyecto de vida, formulario psicosocial (respuesta) |

### Diferenciación clave
- **Coordinador de Programa** ≠ Coordinador Local anterior. Ahora hay **uno por programa por sede**.
- **Tutor** es un rol **nuevo y operativo** (no existía en Fase 1). Reporta al Coordinador de su Programa.
- Un usuario puede tener **múltiples roles** (ej: ser Coordinador de Nueva Generación Y Tutor de un grupo de Discipulado), pero con alcances territoriales diferenciados.

---

## Modelos de Formularios

### Formulario Básico (Intake / Pre-registro + Matrícula Básica)
**Objetivo:** Captación estandarizada + datos mínimos para matrícula.
**Aplicación:** **Todos** los interesados en cualquier programa.

**Campos:**
- Selección: País → Ciudad → Sede → **Programa** (Nueva Generación / Recién Convertido / Discipulado)
- Datos identificación (adulto ≥18 o menor + acudiente)
- Captación: ¿Cómo se enteró? ¿Asiste a DFP? ¿Otra iglesia?
- Consentimientos granulares (generales obligatorio; sensibles/imagen/testimonios opcionales independientes)
- Asentimiento menor 10-17 años
- **Genera:** Solicitud estado=`nuevo` → flujo de contacto/cita → estado=`matriculado`

### Formulario Psicosocial Completo (Caracterización)
**Objetivo:** Recopilar información psicosocial para **caracterización de poblaciones y detección de vulnerabilidades**.
**Aplicación:** **Solo población objetivo/vulnerable** (criterios definidos por equipo psicosocial por programa).

**¿Cuándo se aplica?**
- No es obligatorio para todos los matriculados
- Se activa por: criterios de vulnerabilidad detectados en matrícula, derivación de tutor/coordinador, población objetivo del programa (ej: NNA en Nueva Generación), alertas de riesgo
- El Coordinador de Programa decide cuándo aplicar (no automático)

**Dimensiones que cubre (alineado con compendio investigación psicosocial):**
1. **Sociodemográfica extendida**: composición familiar, vivienda, ingresos, redes de apoyo
2. **Salud física y mental**: discapacidades, enfermedades crónicas, salud mental, consumo sustancias
3. **Bienestar emocional**: escalas validadas (autoestima Rosenberg, resiliencia RS-14, afrontamiento Schwarzer)
4. **Educación y ocupación**: nivel educativo, deserción, competencias, proyecto de vida
5. **Entorno y riesgo**: violencia intrafamiliar, entorno comunitario, redes de riesgo, protección
6. **Espiritualidad y sentido de vida**: motivación, comunidad de fe, valores, propósito
7. **Derechos y vulneraciones**: historial de vulneraciones, rutas de restablecimiento activadas

**Reglas de acceso estrictas (Ley 1581, C-748/11, Acción sin Daño):**
- **Tutor**: Solo registra observaciones conductuales lúdicas de campo. **NO ve** respuestas íntimas del formulario psicosocial.
- **Coordinador de Programa**: Ve banderas agregadas (sí/no autorizado, alertas de riesgo), **NO ve** valores nominales de escalas íntimas.
- **Equipo Psicosocial / Oficial de Datos / Coordinador General**: Únicos con acceso a valores completos (bajo secreto profesional y logs de auditoría).
- **Segregación física**: Respuestas psicosociales almacenadas separadas de la ficha visible; tokenización/anomización para reportes agregados.

---

## Flujo de Negocio Integral

### Fase 1: Captación y Matrícula (Intake Básico)
1. Interesado accede a formulario público → selecciona Sede + **Programa**
2. Completa datos básicos + consentimientos → envía
3. Sistema crea **Solicitud** (estado=`nuevo`) asignada al **Coordinador de Programa** de esa sede
4. Coordinador de Programa contacta (≤48h), agenda cita, verifica documentación física
5. Marca `documentacion_verificada` → `matriculado`
6. **Al matricularse**: Se crea **Ficha Alumno**, se asigna a **Grupo** y **Tutor** del programa

### Fase 2: Asignación y Seguimiento Pedagógico
1. Coordinador de Programa crea/gestiona **Grupos** de su programa
2. Asigna **Tutores** a grupos
3. Asigna **Alumnos** a grupos (dinámico, con pérdida de acceso automática al cambiar de grupo)
4. Tutor registra: asistencias, observaciones lúdicas, avances proyecto de vida
5. Coordinador supervisa: permanencia, carga de tutores, alertas de inasistencia

### Fase 3: Caracterización Psicosocial (Población Objetivo)
1. Coordinador de Programa / Tutor detecta criterio de vulnerabilidad o población objetivo
2. Inicia **Aplicación Formulario Psicosocial** para alumno(s) específico(s)
3. **Quién diligencia**:
   - Menor <18: Acudiente + Asentimiento menor (si 10-17) + Entrevista psicosocial guiada
   - Adulto ≥18: Titular + Entrevista psicosocial guiada
4. Profesional psicosocial / Tutor capacitado aplica el instrumento (no auto-diligenciamiento completo)
5. Resultados → **Perfil Psicosocial** del alumno (acceso restringido)
6. Alertas automáticas si se detectan vulneraciones severas → **Botón silencioso / Ruta de derivación** a Comisarías/EPS
7. Datos agregados anonimizados → **Dashboard directivo** para caracterización poblacional por programa/sede/país

---

## Matriz de Permisos (RBAC + TBAC) - Actualizada

| Rol / Función | Datos Identificación | Datos Sociodemográficos | Bienestar Emocional / Escalas Íntimas | Foto/Video/Imagen | Logs Auditoría | Formulario Psicosocial (valores) | Alertas Vulneración |
|---------------|---------------------|------------------------|--------------------------------------|-------------------|----------------|----------------------------------|---------------------|
| **Coordinador General** | Consultar (global, consolidado) | Consultar (agregado/anonimizado) | **Restringido** (solo agregado disociado) | Consultar (consentimientos globales) | **Consultar/Modificar** (global) | **Consultar** (bajo protocolo) | Recibir alertas críticas |
| **Coordinador País** | Consultar (su país) | Consultar (agregado país) | **Restringido** | Consultar (su país) | Consultar (su país) | **Restringido** (solo banderas) | Recibir + reasignar |
| **Coordinador Programa** | Consultar/Modificar (su programa/sede) | Consultar/Modificar (su programa/sede) | **Restringido** (solo banderas + alertas riesgo) | Consultar/Modificar (su programa) | Consultar (su programa) | **Restringido** (banderas + alertas) | **Activar botón silencioso**, gestionar derivación |
| **Tutor** | Consultar (su grupo: nombres, edades, contactos acudientes) | **Restringido** | **Restringido** (solo observaciones lúdicas propias) | **Restringido** (solo si consentimiento activo) | Prohibido | **Registrar observaciones de campo** / Aplicar instrumento (no ver historial completo) | **Reportar sospecha** (botón silencioso) |
| **Equipo Psicosocial** | Consultar (casos asignados) | Consultar (casos asignados) | **Consultar/Modificar** (casos asignados, secreto profesional) | Consultar (casos asignados) | Consultar (propios) | **Consultar/Modificar** (casos asignados) | Gestionar derivación técnica |
| **Alumno (NNAJ)** | Consultar (propio) | Prohibido | Consultar/Registrar (autoevaluación voluntaria proyecto de vida) | Prohibido | Prohibido | Consultar/Registrar (responder formulario) | Buzón sugerencias |

---

## Reglas de Negocio Críticas (Nuevas / Actualizadas)

### RN-P01: Programa como dimensión obligatoria
Toda solicitud, alumno, grupo, tutor, formulario psicosocial **pertenece a exactamente un programa**. No existe entidad sin programa.

### RN-P02: Coordinador de Programa = dueño administrativo del programa en su sede
- Recibe todas las solicitudes de su programa/sede
- Gestiona grupos y tutores de su programa
- Autoriza aplicación de formulario psicosocial en su programa
- Activar botón silencioso de alerta de vulneración

### RN-P03: Tutor hereda acceso por Grupo (no por alumno individual)
- Acceso automático a alumnos de su grupo asignado
- Pierde acceso **inmediato y automático** si alumno sale del grupo
- No puede crear/editar fichas base; solo observaciones y aplicación de instrumento psicosocial

### RN-P04: Formulario Psicosocial - Aplicación controlada
- No es automático al matricularse
- Requiere **inicio explícito** por Coordinador de Programa o derivación de Tutor
- Se asigna un **Aplicador** (Tutor capacitado o Profesional Psicosocial)
- El aplicador ve solo los casos que tiene asignados
- Cada aplicación genera log de auditoría (quién aplicó, cuándo, a quién)

### RN-P05: Separación física de datos psicosociales íntimos
- Tabla/estructura separada de la ficha alumno visible
- Acceso por RLS estricto: solo roles `psicosocial`, `oficial_datos`, `coordinador_general` leen valores
- Coordinador Programa y Tutor: solo banderas booleanas (`tiene_alerta_riesgo`, `formulario_completado`, `autorizado_sí_no`)
- Exportaciones/análisis: siempre tokenizados/anomizados

### RN-P06: Alerta Silenciosa / Ruta de Derivación
- Botón accesible para Tutor y Coordinador de Programa
- Envío confidencial y prioritario a: Coordinador General + Oficial de Datos + Psicosocial asignado
- Registra en audit_log pero **no visible en ficha del alumno** (protección de la fuente)
- Activa protocolo de derivación a Comisaría de Familia / EPS / ICBF según caso

### RN-P07: Múltiples roles por usuario
- Un usuario puede ser: Coordinador Programa A + Tutor Programa B (distintos programas/sedes)
- Sesión: el usuario selecciona **contexto activo** (rol + programa + sede) al entrar al dashboard
- Permisos se evalúan contra el contexto activo, no contra la unión de todos sus roles

---

## Alcance del Sistema (Todas las Fases)

### Fase 1 - Intake y Matrícula Básica (MVP Actual)
- Formulario público multi-programa (selector Programa)
- Bandeja Coordinador de Programa (gestión solicitudes → matrícula)
- Creación Ficha Alumno + Asignación Grupo + Tutor
- Dashboard País/General (supervisión multi-programa)
- Auditoría, consentimientos, RLS multi-programa

### Fase 2 - Gestión Pedagógica y Grupos
- CRUD Grupos por Coordinador de Programa
- CRUD Tutores (registro, asignación a grupos, código ético)
- Registro asistencias por Tutor
- Observaciones lúdicas / Proyecto de vida
- Dashboard Tutor (mis grupos, mis alumnos, mis tareas)
- Alertas inasistencia / deserción

### Fase 3 - Caracterización Psicosocial
- Módulo Formulario Psicosocial Completo (instrumento digitalizado)
- Asignación de Aplicadores (Tutores capacitados / Psicosociales)
- Perfil Psicosocial por alumno (acceso restringido)
- Botón silencioso alerta vulneración + ruta derivación
- Dashboard analítico directivo: caracterización poblacional por programa/sede/país
- Reportes anonimizados para planeación metodológica

### Fase 4 - Portal Alumno/Acudiente + Internacionalización
- Cuentas alumno/acudiente (Auth)
- Ver progreso, certificados, actualizar datos, Habeas Data self-service
- Multi-idioma (EN, PT, FR)
- Instancias dedicadas por país (data residency)

---

## Riesgos Actualizados

| Riesgo | Prob. | Impacto | Mitigación |
|--------|-------|---------|------------|
| **Complejidad RLS multi-programa + multi-rol** | Alta | Crítico | Tests RLS automatizados obligatorios en CI; separation of concerns física (tablas separadas por sensibilidad); auditoría semanal |
| **Fuga de datos psicosociales íntimos por error de permisos** | Media | Crítico | **Separación física de tablas** (no solo columnas); tokenización en reportes; acceso solo via vista controlada con log obligatorio |
| **Coordinadores de Programa no gestionan solicitudes en 48h** | Alta | Alto | Alertas escaladas automáticas (48h local → 72h país → general); KPI visible; reasignación fácil |
| **Tutores acceden a historial psicosocial completo de alumno** | Baja | Crítico | RLS: tutor solo ve sus observaciones + aplica instrumento; nunca ve respuestas previas completas |
| **Formulario psicosocial aplicado sin criterio técnico (sobrecarga)** | Media | Medio | Requiere autorización Coordinador Programa; criterios de población objetivo definidos por psicosocial; cupo por sede |
| **Múltiples roles confunden al usuario (contexto activo)** | Media | Medio | Selector de contexto visual claro; breadcrumb muestra rol+programa+sede activo; validación en cada acción server-side |

---

## Supuestos Arquitectónicos (Decisiones ante vacíos)

| # | Supuesto | Justificación |
|---|----------|---------------|
| S-A01 | **Un alumno pertenece a UN solo programa a la vez** | Simplicidad operativa; si cambia de programa = nueva matrícula / transferencia con pérdida de acceso anterior |
| S-A02 | **Un tutor pertenece a UN solo programa** | Especialización pedagógica; evita conflictos de acceso; si apoya otro = usuario distinto o rol adicional con contexto separado |
| S-A03 | **Formulario psicosocial = instrumento guiado, no auto-diligenciado** | Población vulnerable requiere entrevista; reduce sesgo; garantiza calidad de datos; tutor/psicosocial aplica |
| S-A04 | **Escalas validadas (Rosenberg, RS-14, Schwarzer) se digitalizan tal cual** | Validez psicométrica; scoring automático en backend; alertas por puntajes umbral |
| S-A05 | **Equipo psicosocial existe y tiene usuarios en Auth antes de Fase 3** | Requisito previo declarado; rol `psicosocial` se crea en Fase 1 pero se poblar en Fase 3 |
| S-A06 | **Botón silencioso = notificación push/email a triada (General + Datos + Psicosocial)** | No crea ticket visible en ficha; protege al reportante; trazabilidad en audit_log |
| S-A07 | **Catálogo de sedes y programas lo mantiene Coordinador General (CRUD admin)** | Volumen bajo; cambios poco frecuentes; evita dependencia externa |
| S-A08 | **WCAG 2.1 AA obligatorio en TODAS las interfaces (público + dashboards + psicosocial)** | Población vulnerable; riesgo legal/reputacional; shadcn/Radix facilita cumplimiento |
| S-A09 | **Retención formulario psicosocial: política definida por abogado antes de Fase 3** | Datos ultra-sensibles; requiere base legal específica; no purga automática sin validación |
| S-A10 | **Dominio único agnóstico (subdominio o ruta); multi-tenant lógico por sede+programa** | Decisión de branding no bloquea arquitectura; cookies/CORS simples |

---

## Preguntas Abiertas para Definición Técnica

1. **Selector de Programa en formulario público**: ¿Orden fijo (Nueva Generación, Recién Convertido, Discipulado) o dinámico según sedes que tengan el programa activo?
2. **Criterios de población objetivo para formulario psicosocial**: ¿Definidos por programa en configuración (ej: Nueva Generación = todos NNA; Recién Convertido = solo si indicador riesgo; Discipulado = muestra aleatoria 20%)?
3. **¿Quiénes son los "Aplicadores" del formulario psicosocial?** ¿Solo tutores capacitados? ¿Psicólogos/TS exclusivos? ¿Mixto?
4. **Scoring automático de escalas**: ¿Se calcula en backend al guardar? ¿Genera alerta automática si supera umbral (ej: Rosenberg <15 = baja autoestima)?
5. **Transferencia de alumno entre programas**: ¿Proceso administrativo (Coordinador Programa origen + destino) o automático con validación?
6. **Historial de formularios psicosociales**: ¿Se versiona (se guarda cada aplicación) o se sobrescribe (solo última)? Para seguimiento longitudinal.
7. **Notificaciones push/app para tutores** (recordatorio asistencia, nueva observación, alerta): ¿Fase 2 o 3? ¿PWA + Service Worker + Push API?
8. **Dashboard directivo (Fase 3)**: ¿Metabase/Superset embebido o custom en Next.js? ¿Frecuencia de actualización (tiempo real vs batch nocturno)?

---

*Documento actualizado como fuente de verdad del negocio multi-programa. Próxima etapa: **Arquitectura técnica integral** (Architecture.md) usando skill `arquitecto-software`, cubriendo Fases 1-3 como base unificada.*