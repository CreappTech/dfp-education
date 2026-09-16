import { z } from "zod"

const uuid = z.string().uuid()

// "" / null / undefined se traducen a "sin cupo" (sin límite).
const cupoInput = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : v),
  z.coerce
    .number()
    .int({ message: "El cupo debe ser un número entero." })
    .min(1, { message: "El cupo debe estar entre 1 y 60 alumnos." })
    .max(60, { message: "El cupo máximo es de 60 alumnos." }),
)

export const crearGrupoSchema = z.object({
  programaId: uuid,
  sedeId: uuid,
  nombre: z
    .string()
    .trim()
    .min(3, { message: "El nombre del grupo debe tener al menos 3 caracteres." })
    .max(80, { message: "El nombre del grupo no puede superar 80 caracteres." }),
  cupo: cupoInput.optional(),
})

export const asignarTutorSchema = z.object({
  grupoId: uuid,
  tutorId: uuid,
  fechaInicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Fecha de inicio inválida." }),
  fechaFin: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Fecha final inválida." })
    .optional(),
})

export const finalizarAsignacionSchema = z.object({
  asignacionId: uuid,
})

export const detalleGrupoSchema = z.object({
  grupoId: uuid,
})

export const asignarAlumnoSchema = z.object({
  grupoId: uuid,
  alumnoId: uuid,
  fechaIngreso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Fecha de ingreso inválida." }),
})

export const retirarAlumnoSchema = z.object({
  grupoId: uuid,
  alumnoId: uuid,
})

export const crearCicloRotacionSchema = z.object({
  programaId: uuid,
  duracionSemanas: z.number().int().min(1).max(52, { message: "La duración debe estar entre 1 y 52 semanas." }),
  fechaInicioCiclo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Fecha de inicio inválida." }),
  tutores: z
    .array(
      z.object({
        tutorId: uuid,
        orden: z.number().int().min(1),
      }),
    )
    .min(2, { message: "Se necesitan al menos 2 tutores para configurar la rotación." })
    .max(16, { message: "Máximo 16 tutores por ciclo de rotación." }),
})

export const previsualizarRotacionSchema = z.object({
  cicloId: uuid,
  grupoIds: z.array(uuid).min(1, { message: "Selecciona al menos un grupo." }),
  numPeriodos: z.number().int().min(1).max(52),
})

export const confirmarRotacionSchema = previsualizarRotacionSchema

export const registrarReemplazoSchema = z.object({
  grupoId: uuid,
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Fecha inválida." }),
  tutorTitularId: uuid,
  tutorSuplenteId: uuid,
  motivo: z.enum(["incapacidad", "permiso", "otro"], { message: "Motivo de reemplazo inválido." }),
})

export const abrirSesionDelDiaSchema = z.object({
  grupoId: uuid,
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Fecha inválida." }),
})

export const eliminarGrupoSchema = z.object({
  grupoId: uuid,
})

export const marcarAsistenciaSchema = z.object({
  sesionId: uuid,
  asistencias: z
    .array(
      z.object({
        alumnoId: uuid,
        estado: z.enum(["presente", "ausente", "tarde", "justificado"], { message: "Estado de asistencia inválido." }),
        observacion: z.string().trim().max(300).nullish(),
      }),
    )
    .min(1, { message: "No hay registros de asistencia." }),
})