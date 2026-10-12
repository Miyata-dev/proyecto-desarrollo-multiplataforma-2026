import { z } from 'zod'

export const uuidSchema = z.uuid()
export const isoDateSchema = z.iso.datetime({ offset: true })
export const dateOnlySchema = z.iso.date()
export const nonNegativeNumber = z.number().nonnegative()
export const positiveNumber = z.number().positive()