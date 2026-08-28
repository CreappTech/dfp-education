# Especificación: Formularios de Registro de Alumnos

> Deriva de Business.md / Architecture.md / Features.md. Este documento separa y cierra el alcance de los dos formularios de captura de datos del alumno.

---

## Resumen

Se definen **2 formularios**, con momento de aplicación y responsables distintos:

| Formulario | Cuándo | Quién lo diligencia | Estado en esta fase |
|---|---|---|---|
| 1. Datos Básicos e Intake | Al momento de captación/inscripción | Coordinador, Tutor (interno) o el propio interesado (público) | **Se implementa ahora** |
| 2. Psicosocial | Post-matrícula, solo población objetivo | Tutor o Coordinador, en sitio, guiado | **Diferido — no se implementa en esta fase** |

---

## Formulario 1: Datos Básicos del Alumno (Intake)

### Objetivo
Capturar identificación y datos demográficos del alumno, aplicar ramificación automática por edad, y registrar los consentimientos legales mínimos requeridos para iniciar el proceso de matrícula.

### Campos

**Datos básicos (siempre visibles):**
- Nombres, apellidos
- Fecha de nacimiento → edad autocalculada (determina la ramificación)
- Tipo de documento, número de documento
- Teléfono, correo
- Sede
- Programa (Nueva Generación / Recién Convertido / Discipulado)

**Datos demográficos:**
- Dirección, barrio, departamento, municipio (+ país, si aplica alcance multi-país)
- Sexo
- Estrato
- Colegio, grado
- Canal de captación (¿cómo se enteró?)
- ¿Asiste actualmente a DFP? / ¿Asiste a otra iglesia? (+ nombre si aplica)

**Condicional — solo si el alumno es menor de edad (según la edad autocalculada):**
- Datos del tutor/acudiente responsable: nombre, parentesco, tipo de documento, número de documento, teléfono, correo
- Documento de custodia, si el responsable no es el padre/madre biológico (heredado de Business.md)

**Consentimientos — 2 checkboxes (textos legales aún por definir):**
- [ ] Aceptación de consentimientos (general, del programa)
- [ ] Aceptación de tratamiento de datos (Habeas Data)

> Aunque el texto legal todavía no existe, cada checkbox debe modelarse como una entidad independiente y versionada: `tipo`, `otorgado (sí/no)`, `versión_texto`, `timestamp`, `IP`. Esto evita rediseñar el esquema cuando el contenido legal quede definido, y deja trazabilidad exigible desde el día 1.
> Alcance confirmado: **solo estos 2 consentimientos** en esta fase (no se implementa el modelo granular de sensibles/imagen/testimonios/transferencia internacional de Business.md — queda fuera de alcance por ahora).

### Vías de diligenciamiento

**Vía A — Interna**
- El Coordinador o el Tutor lo diligencian desde el backoffice autenticado.
- **Estado inicial: `pendiente`** (igual que la vía pública — toda solicitud, sin importar quién la origina, requiere el mismo paso de confirmación).

**Vía B — Pública**
- **Landing pública única** (una sola landing para todas las sedes/programas): muestra los programas disponibles a través de la iglesia; el interesado elige sede y programa dentro de esa misma landing.
- Desde ahí accede al link del Formulario 1.
- Al enviarse, la solicitud queda en estado **`pendiente`**.
- El coordinador de programa/sede contacta y valida la información (llamada u otro medio).
- Transición manual: `pendiente → confirmado` (matriculado).

### Máquina de estados (Formulario 1)

```
pendiente ──► confirmado (matriculado)
    │
    └──► rechazado (motivo obligatorio, desde cualquier estado)
```

Ambas vías (A y B) alimentan la **misma** máquina de estados y el mismo flujo de confirmación — no hay atajo que salte la validación del coordinador, independientemente de quién haya originado el registro.

### Fuera de alcance de este formulario
- Consentimientos granulares (sensibles, imagen, testimonios, transferencia internacional) — quedan pendientes de una definición legal posterior.
- Subida de soportes documentales durante el formulario público (ver S-03 de Architecture.md: los soportes se suben en la cita presencial, no en el formulario).

---

## Formulario 2: Psicosocial

- **No se diseña ni se implementa en esta fase.**
- Se diligencia en sitio, guiado por el Tutor o el Coordinador (no autodiligenciado por el alumno/acudiente).
- Aplica **solo a programas específicos** — cuáles, queda por definir cuando se aborde esta fase.
- Las 7 dimensiones y las reglas de acceso (RN-P04, RN-P05) ya están documentadas en Business.md y no se repiten aquí; este documento solo deja constancia de que el módulo queda fuera de esta entrega.

---

## Resumen de decisiones tomadas en esta ronda

| Punto | Decisión |
|---|---|
| Estado inicial vía interna (Coordinador/Tutor) | `pendiente`, igual que la vía pública |
| Cantidad de consentimientos en Formulario 1 | 2 (aceptación general + tratamiento de datos) |
| Estructura de la landing pública | Una sola landing global, selección de sede/programa dentro de ella |
| Formulario Psicosocial | Fuera de alcance en esta fase |
