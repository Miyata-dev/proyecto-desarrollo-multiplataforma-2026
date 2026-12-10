import { z } from 'zod'

export const TIEMPOS_COMIDA = [
  'DESAYUNO',
  'ALMUERZO',
  'MERIENDA',
  'CENA',
  'COLACION',
] as const

export const detallePlanInputSchema = z.object({
  alimentoId: z.string().min(1, 'El código de barras del alimento es obligatorio'),
  tiempoComida: z.enum(TIEMPOS_COMIDA),
  cantidad: z.number().positive('La cantidad debe ser mayor a 0').default(1),
  notas: z.string().max(255).optional(),
})

export const crearPlanSchema = z.object({
  usuarioId: z.string().uuid('ID de paciente inválido'),
  titulo: z.string().min(3, 'El título debe tener al menos 3 caracteres').max(120),
  descripcion: z.string().max(1000).optional(),
  fechaFin: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Fecha de fin inválida' })
    .optional(),
  detalles: z
    .array(detallePlanInputSchema)
    .min(1, 'El plan debe incluir al menos un alimento'),
})

export const planIdParamsSchema = z.object({
  id: z.string().uuid('ID de plan inválido'),
})

export const pacienteIdParamsSchema = z.object({
  usuarioId: z.string().uuid('ID de paciente inválido'),
})

export const cambiarEstadoPlanSchema = z.object({
  activo: z.boolean(),
})

export type CrearPlanInput = z.infer<typeof crearPlanSchema>