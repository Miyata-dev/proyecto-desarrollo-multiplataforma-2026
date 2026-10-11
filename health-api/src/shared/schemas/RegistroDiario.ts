import { z } from 'zod'
import { dateOnlySchema, nonNegativeNumber, uuidSchema } from './helpers'

export const registroDiarioSchema = z.object({
  id: uuidSchema,
  fecha: dateOnlySchema,          // ← @db.Date, no datetime
  totalCalorias: nonNegativeNumber,
  sincronizado: z.boolean(),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
  usuarioId: uuidSchema,
})

export const createRegistroDiarioSchema = registroDiarioSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
})

export type RegistroDiario = z.infer<typeof registroDiarioSchema>