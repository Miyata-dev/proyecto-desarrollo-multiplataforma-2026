import { z } from 'zod'
import { nonNegativeNumber } from './helpers'

export const alimentoSchema = z.object({
  codigoBarras: z.string().min(1).max(64),
  nombre: z.string().min(1).max(255),
  calorias: nonNegativeNumber,
  proteinas: nonNegativeNumber,
  carbohidratos: nonNegativeNumber,
  grasas: nonNegativeNumber,
})

export const createAlimentoSchema = alimentoSchema

export const alimentoParamsSchema = z.object({
  codigoBarras: z.string().min(1).max(64),
})

export const alimentoQuerySchema = z.object({
  q: z.string().trim().min(1).max(255).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
})

export const alimentoListResponseSchema = z.object({
  items: z.array(alimentoSchema),
  total: z.number().int().nonnegative(),
})

export type Alimento = z.infer<typeof alimentoSchema>
export type AlimentoParams = z.infer<typeof alimentoParamsSchema>
export type AlimentoQuery = z.infer<typeof alimentoQuerySchema>