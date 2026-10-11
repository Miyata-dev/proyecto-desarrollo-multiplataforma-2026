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

export type Alimento = z.infer<typeof alimentoSchema>