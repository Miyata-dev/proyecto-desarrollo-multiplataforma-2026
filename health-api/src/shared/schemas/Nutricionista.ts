import { z } from 'zod'
import { uuidSchema } from './helpers'

export const nutricionistaSchema = z.object({
  id: uuidSchema,
  email: z.email().max(255),
  passwordHash: z.string().min(60).max(255),
  especialidad: z.string().min(1).max(255),
})

export const createNutricionistaSchema = nutricionistaSchema.omit({
  id: true,
})

export const updateNutricionistaSchema = createNutricionistaSchema
  .omit({ passwordHash: true })
  .partial()

export type Nutricionista = z.infer<typeof nutricionistaSchema>