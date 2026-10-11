import { z } from 'zod'
import { uuidSchema } from './helpers'

export const usuarioSchema = z.object({
  id: uuidSchema,
  nombre: z.string().min(1).max(255),
  email: z.email().max(255),
  passwordHash: z.string().min(60).max(255),
  nutricionistaId: uuidSchema.nullable(),
})

export const createUsuarioSchema = usuarioSchema.omit({ id: true })

export const updateUsuarioSchema = createUsuarioSchema
  .omit({ passwordHash: true })
  .partial()

export type Usuario = z.infer<typeof usuarioSchema>