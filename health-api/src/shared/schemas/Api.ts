import { z } from 'zod'
import { dateOnlySchema, nonNegativeNumber, positiveNumber, uuidSchema } from './helpers'
import { roleSchema } from '../types/role'

export const loginRequestSchema = z.object({
  email: z.email().max(255),
  password: z.string().min(8).max(128),
})

export const loginResponseSchema = z.object({
  token: z.string(),
  expiresIn: z.number().int().positive(),
  user: z.object({
    id: z.uuid(),
    email: z.email(),
    nombre: z.string(),
    role: roleSchema,
  }),
})

export const registerRequestSchema = z.object({
  nombre: z.string().min(1).max(255),
  email: z.email().max(255),
  password: z.string().min(8).max(128),
})

export const syncDetalleSchema = z.object({
  id: uuidSchema,
  alimentoId: z.string().min(1).max(64),
  cantidad: positiveNumber,
  updatedAt: z.iso.datetime({ offset: true }),
})

export const syncRecordSchema = z.object({
  id: uuidSchema,
  usuarioId: uuidSchema,
  fecha: dateOnlySchema,
  totalCalorias: nonNegativeNumber,
  sincronizado: z.boolean(),
  updatedAt: z.iso.datetime({ offset: true }),
  detalles: z.array(syncDetalleSchema).min(1),
})

export const syncRequestSchema = z.object({
  deviceId: z.string().min(1).max(128),
  lastSyncTimestamp: z.iso.datetime({ offset: true }),
  registros: z.array(syncRecordSchema).min(1),
})

export const syncResponseSchema = z.object({
  sincronizados: z.array(uuidSchema),
  conflictos: z.array(z.object({
    id: uuidSchema,
    resolucion: z.literal('last-write-wins'),
    updatedAt: z.iso.datetime({ offset: true }),
  })),
})

export const idParamSchema = z.object({ id: uuidSchema })

export type LoginRequest = z.infer<typeof loginRequestSchema>
export type LoginResponse = z.infer<typeof loginResponseSchema>
export type SyncRequest = z.infer<typeof syncRequestSchema>
export type RegisterRequest = z.infer<typeof registerRequestSchema>