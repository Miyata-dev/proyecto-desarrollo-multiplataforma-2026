import { z } from 'zod'
import { positiveNumber, uuidSchema } from './helpers'

export const detalleRegistroSchema = z.object({
  id: uuidSchema,
  cantidad: positiveNumber.default(1),
  registroDiarioId: uuidSchema,
  alimentoId: z.string().min(1).max(64), 
})

export const createDetalleRegistroSchema = detalleRegistroSchema.omit({
  id: true,
})

export type DetalleRegistro = z.infer<typeof detalleRegistroSchema>