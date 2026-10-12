import { z } from 'zod'

export const roleSchema = z.enum(['usuario', 'nutricionista'])
export type Role = z.infer<typeof roleSchema>

export const ROLES = roleSchema.enum // tipar role