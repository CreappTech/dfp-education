import { z } from 'zod'

const uuid = z.string().uuid()

const cantidadInt = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : v),
    z.coerce
      .number()
      .int({ message: 'La cantidad debe ser un número entero.' })
      .min(min, { message: `La cantidad debe estar entre ${min} y ${max}.` })
      .max(max, { message: `La cantidad no puede superar ${max}.` }),
  )

const ordenInput = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? undefined : v),
  z.coerce
    .number()
    .int({ message: 'El orden debe ser un número entero.' })
    .min(1, { message: 'El orden debe ser al menos 1.' })
    .max(99, { message: 'El orden no puede superar 99.' })
    .default(1),
)

export const crearModuloSchema = z.object({
  programaId: uuid,
  nombre: z
    .string()
    .trim()
    .min(3, { message: 'El nombre del módulo debe tener al menos 3 caracteres.' })
    .max(100, { message: 'El nombre del módulo no puede superar 100 caracteres.' }),
  descripcion: z.string().trim().max(500, { message: 'La descripción no puede superar 500 caracteres.' }).nullish(),
  orden: ordenInput,
})

export const crearMaterialSchema = z.object({
  moduloId: uuid,
  nombre: z
    .string()
    .trim()
    .min(3, { message: 'El nombre del material debe tener al menos 3 caracteres.' })
    .max(120, { message: 'El nombre del material no puede superar 120 caracteres.' }),
  descripcion: z.string().trim().max(500, { message: 'La descripción no puede superar 500 caracteres.' }).nullish(),
  unidad: z.enum(['pieza', 'kit', 'paquete'], { message: 'Unidad inválida.' }),
})

export const solicitarMaterialSchema = z.object({
  materialId: uuid,
  sedeId: uuid,
  cantidadSolicitada: cantidadInt(1, 100000),
  notas: z.string().trim().max(500, { message: 'Las notas no pueden superar 500 caracteres.' }).nullish(),
})

export const recibirMaterialSchema = z.object({
  inventarioSedeId: uuid,
  cantidadRecibida: cantidadInt(0, 100000),
  notas: z.string().trim().max(500, { message: 'Las notas no pueden superar 500 caracteres.' }).nullish(),
})

export const registrarDistribucionSchema = z.object({
  inventarioSedeId: uuid,
  distribuciones: z
    .array(
      z.object({
        alumnoId: uuid,
        entregado: z.boolean(),
        motivoNoEntrega: z
          .enum(['ausente', 'no_retiro', 'material_insuficiente', 'retiro_programa', 'danado', 'otro'])
          .nullish(),
        notas: z.string().trim().max(300, { message: 'Las notas no pueden superar 300 caracteres.' }).nullish(),
      }),
    )
    .min(1, { message: 'No hay registros de distribución.' }),
})